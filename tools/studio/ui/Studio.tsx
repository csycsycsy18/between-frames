import { defaultSiteCopy, type SiteCopy } from '../../../src/content/site-copy.ts';
import { EntranceCoverEditor } from './EntranceCoverEditor.tsx';
import { PageCopyEditor } from './PageCopyEditor.tsx';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { CuratorProfile } from '../../../src/types/gallery.ts';
import type { CollectionKind, StudioCollections } from '../content/editor-content.ts';
import { CollectionEditor, ProfileEditor } from './Editors.tsx';
import { catalogue, references, type ArtworkDraft, type EntranceCoverDraft, type ManagedAsset, type MediaDraft } from '../content/media-content.ts';
import type { MediaRecord } from '../media/records.ts';
import { AssetManager, Attachment } from './AssetManager.tsx';
import { ArtworkEditor } from './ArtworkEditor.tsx';
import { MediaPanel } from './MediaPanel.tsx';
import { HistoryPanel } from './HistoryPanel.tsx';
import { ReleasePanel } from './ReleasePanel.tsx';
import { Settings, type Backup, type Workspace } from './Settings.tsx';
import { initialCollections } from './editor-model.ts';
import styles from './Studio.module.css';

const labels = { profile: '个人资料', projects: '技术项目', experiences: '经历与荣誉', links: '链接', media: '素材库', artworks: '作品档案', pages: '页面文案', history: '草稿与历史', release: '预览与发布检查', settings: '设置与备份' } as const;
type Section = keyof typeof labels;
const isCollection = (section: Section): section is CollectionKind => section === 'projects' || section === 'experiences' || section === 'links';
interface Draft {
  revision: string;
  profile: CuratorProfile;
  collections?: StudioCollections;
  media?: MediaDraft;
  site?: SiteCopy;
  entranceCover?: EntranceCoverDraft | null;
}
interface EditorDraft extends Draft { collections: StudioCollections; media: MediaDraft; site: SiteCopy }
type ErrorBody = { error?: string; fields?: string[]; revision?: string; code?: string };
class ApiError extends Error {
  status: number;
  response: ErrorBody;
  constructor(status: number, response: ErrorBody) {
    super(response.error || 'Studio 请求失败。');
    this.status = status;
    this.response = response;
  }
}
async function api<T>(path: string, token?: string, body?: unknown, method: 'PUT' | 'POST' = 'PUT'): Promise<T> {
  const headers = new Headers({ 'x-studio-request': '1' });
  if (token) headers.set('x-studio-session', token);
  if (body !== undefined) headers.set('content-type', 'application/json');
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : method, headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new ApiError(response.status, await response.json() as ErrorBody);
  return await response.json() as T;
}
const storageKey = 'between-frames-studio-session';
let connecting: Promise<{ token: string }> | undefined;
function connectStudio() {
  connecting ??= (async () => {
    const activation = new URLSearchParams(window.location.hash.slice(1)).get('studio');
    if (!activation) return api<{ token: string }>('/api/session', localStorage.getItem(storageKey) ?? undefined);
    const response = await fetch('/api/session', { method: 'POST', headers: {
      'x-studio-request': '1', 'x-studio-activation': activation,
    } });
    if (!response.ok) throw new Error('请使用终端显示的最新 Studio 启动链接。');
    const session = await response.json() as { token: string };
    localStorage.setItem(storageKey, session.token);
    history.replaceState(null, '', location.pathname + location.search);
    return session;
  })().finally(() => { connecting = undefined; });
  return connecting;
}

const editable = (draft: Draft, works: ArtworkDraft[], copy: SiteCopy): EditorDraft => ({
  ...draft, site: draft.site ?? copy, collections: draft.collections ?? initialCollections(draft.profile), media: draft.media ?? { assets: [], artworks: works },
});
const fieldNames: Record<string, string> = {
  siteTitle: '站点名称', curatorName: '显示名', category: '分类或技能分组名称', title: '标题', slug: '项目短名（必填且须唯一）',
  href: '链接地址或仓库链接', ended: '结束月份', placement: '展示位置',
};

export function Studio() {
  const [section, setSection] = useState<Section>('profile');
  const [token, setToken] = useState('');
  const [workspace, setWorkspace] = useState<Workspace>();
  const [records, setRecords] = useState<MediaRecord[]>([]);
  const [working, setWorking] = useState<EditorDraft>();
  const latestWorking = useRef(working);
  useLayoutEffect(() => { latestWorking.current = working; }, [working]);
  const [saved, setSaved] = useState<EditorDraft>();
  const [remote, setRemote] = useState<EditorDraft>();
  const [conflict, setConflict] = useState(false);
  const [uncertainRevision, setUncertainRevision] = useState<string>();
  const [busy, setBusy] = useState(true);
  const [undoStack, setUndoStack] = useState<EditorDraft[]>([]);
  const [backup, setBackup] = useState<Backup>();
  const [backupError, setBackupError] = useState(false);
  const [visitorUrl, setVisitorUrl] = useState<string>();
  const [openingVisitor, setOpeningVisitor] = useState(false);
  const [notice, setNotice] = useState<{ error: boolean; text: string }>();
  const dirty = !!working && JSON.stringify(working) !== JSON.stringify(saved);

  const apply = useCallback((draft: Draft, works: ArtworkDraft[] = [], copy: SiteCopy = defaultSiteCopy) => {
    const next = editable(draft, works, copy);
    setWorking(next);
    setSaved(next);
    setUndoStack([]);
    setRemote(undefined);
    setConflict(false);
    setUncertainRevision(undefined);
  }, []);
  function edit(next: EditorDraft) {
    if (!working || JSON.stringify(next) === JSON.stringify(working)) return;
    setUndoStack((history) => [...history.slice(-49), working]);
    setWorking(next);
  }

  function undo() {
    const previous = undoStack.at(-1);
    if (!previous) return;
    setWorking(previous);
    setUndoStack(undoStack.slice(0, -1));
    setNotice(undefined);
  }

  async function readLatest() {
    const session = await connectStudio();
    const draft = await api<Draft>('/api/draft', session.token);
    setToken(session.token);
    return editable(draft, workspace?.artworkDrafts ?? [], workspace?.siteCopy ?? defaultSiteCopy);
  }
  async function reload(ask: boolean) {
    if (ask && dirty && !window.confirm('丢弃本窗口未保存的编辑并读取最新草稿？')) return;
    setBusy(true);
    try {
      const session = await connectStudio();
      const [next, details] = await Promise.all([api<Draft>('/api/draft', session.token), api<Workspace>('/api/workspace', session.token)]);
      setToken(session.token);
      apply(next, details.artworkDrafts, details.siteCopy);
      setWorkspace(details);
      setNotice(undefined);
    } catch {
      setNotice({ error: true, text: '无法读取工作区。请从终端显示的 Studio 启动链接打开。' });
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await connectStudio();
        const [draft, details] = await Promise.all([api<Draft>('/api/draft', session.token), api<Workspace>('/api/workspace', session.token)]);
        if (!active) return;
        setToken(session.token);
        setWorkspace(details);
        apply(draft, details.artworkDrafts, details.siteCopy);
      } catch {
        if (active) setNotice({ error: true, text: '无法读取工作区。请从终端显示的 Studio 启动链接打开。' });
      } finally {
        if (active) setBusy(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [apply]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (section !== 'settings' || !token) return;
    let active = true;
    void api<Backup>('/api/backup', token).then((value) => {
      if (active) { setBackup(value); setBackupError(false); }
    }).catch(() => {
      if (active) { setBackup(undefined); setBackupError(true); }
    });
    return () => { active = false; };
  }, [section, token, saved?.revision]);

  async function refreshBackup() {
    setBusy(true);
    try {
      setBackup(await api<Backup>('/api/backup', token));
      setBackupError(false);
    } catch {
      setBackup(undefined);
      setBackupError(true);
    } finally {
      setBusy(false);
    }
  }

  async function restore(backupRevision: string) {
    if (!saved || busy || conflict) return;
    const prompt = dirty
      ? '恢复备份会生成新修订，并丢弃本窗口未保存的编辑。继续恢复？'
      : '恢复最近备份，并保留恢复前的草稿作为上一份修订？';
    if (!window.confirm(prompt)) return;

    setBusy(true);
    setUncertainRevision(undefined);
    try {
      const next = await api<Draft>('/api/backup/restore', token, {
        expectedRevision: saved.revision, backupRevision,
      });
      apply(next, workspace?.artworkDrafts ?? [], workspace?.siteCopy ?? defaultSiteCopy);
      setNotice({ error: false, text: '已恢复最近备份。' });
    } catch (error) {
      if (error instanceof ApiError && [401, 409, 503].includes(error.status)) {
        if (error.status === 503) setUncertainRevision(error.response.revision);
        const loaded = await compareLatest();
        setNotice({ error: true, text: loaded
          ? '恢复状态需要核对。请比对当前可读修订，本窗口编辑仍保留。'
          : '暂时无法读取对照草稿，请重试比对。' });
      } else if (error instanceof ApiError && error.status === 422) {
        await refreshBackup();
        setNotice({ error: true, text: '最近备份无法恢复，当前草稿仍保留。' });
      } else {
        setNotice({ error: true, text: '恢复未确认，当前编辑仍保留。' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function openVisitor() {
    if (openingVisitor) return;
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    setOpeningVisitor(true);
    try {
      const { url } = await api<{ url: string }>('/api/visitor', token, {}, 'POST');
      if (url !== '/preview/visitor/' && !/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw new Error('Invalid local site URL');
      setVisitorUrl(url);
      if (tab) tab.location.replace(url);
    } catch {
      tab?.close();
      setNotice({ error: true, text: '无法打开当前网站。请检查 Studio 服务的终端输出。' });
    } finally {
      setOpeningVisitor(false);
    }
  }

  async function compareLatest() {
    setRemote(undefined);
    setConflict(true);
    try {
      setRemote(await readLatest());
      return true;
    } catch {
      return false;
    }
  }
  async function retryComparison() {
    setBusy(true);
    const loaded = await compareLatest();
    setNotice({ error: true, text: loaded ? '已读取最新修订，本窗口编辑仍保留。' : '暂时无法读取对照草稿，请重试。' });
    setBusy(false);
  }

  async function materializeCover(legacyId?: 'ai-01') {
    if (!working || !saved || busy || conflict) return;
    if (!legacyId && (working.entranceCover !== undefined || !workspace?.entranceCover)) return;
    setBusy(true);
    setNotice(undefined);
    try {
      const result = await api<{ cover: EntranceCoverDraft; records: MediaRecord[]; sourceContentId?: string }>(
        '/api/workspace/entrance-cover/materialize', token, { expectedRevision: saved.revision, legacyId }, 'POST');
      if (legacyId && result.cover.source.kind !== 'asset') throw new Error('Expected a retained managed artwork');
      setRecords(result.records);
      if (latestWorking.current !== working) {
        setNotice({ error: true, text: '保全期间草稿已变化。请核对当前封面后重试。' });
        return;
      }
      let cover = result.cover;
      if (cover.source.kind === 'asset') {
        const physicalIds = result.records.map(({ id }) => id);
        const target = result.sourceContentId;
        const aliases = target && physicalIds.includes(target)
          ? catalogue(physicalIds, working.media.assets).filter((asset) => !asset.archived && asset.contentId === target) : [];
        const returnedId = cover.source.id;
        const match = aliases.find(({ id }) => id === returnedId) ?? aliases.find(({ id }) => id === target) ?? aliases[0];
        if (!match) {
          setNotice({ error: true, text: '当前草稿没有指向已保全原图的可用素材。请核对图库中的图片替换和归档状态，草稿已保留。' });
          return;
        }
        cover = { ...cover, source: { kind: 'asset', id: match.id } };
      }
      setNotice({ error: false, text: '已保全公开图片，保存草稿后生效。' });
      return cover;
    } catch (error) {
      if (error instanceof ApiError && [401, 409].includes(error.status)) {
        await compareLatest();
        setNotice({ error: true, text: '会话或修订已变化，请读取最新工作区后重试。' });
      } else {
        setNotice({ error: true, text: '未能读取可编辑的封面，当前草稿编辑已保留。' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function save(revision?: string) {
    if (!working || !saved || busy) return;
    setBusy(true);
    setNotice(undefined);
    setUncertainRevision(undefined);
    try {
      const next = await api<Draft>('/api/draft', token, {
        expectedRevision: revision ?? saved.revision,
        profile: working.profile,
        collections: working.collections,
        ...(JSON.stringify(working.media) !== JSON.stringify(saved.media) ? { media: working.media } : {}),
        ...(JSON.stringify(working.entranceCover) !== JSON.stringify(saved.entranceCover) ? { entranceCover: working.entranceCover } : {}),
        ...(JSON.stringify(working.site) !== JSON.stringify(saved.site) ? { site: working.site } : {}),
      });
      apply(next, workspace?.artworkDrafts ?? [], workspace?.siteCopy ?? defaultSiteCopy);
      setNotice({ error: false, text: '草稿已保存。' });
    } catch (error) {
      if (error instanceof ApiError && (error.status === 409 || error.status === 401)) {
        const loaded = await compareLatest();
        setNotice({ error: true, text: loaded
          ? '草稿修订或会话已更新。本窗口编辑仍保留，请核对最新草稿。'
          : '暂时无法读取对照草稿。本窗口编辑仍保留，请重试比对。' });
      } else if (error instanceof ApiError && error.status === 503) {
        setUncertainRevision(error.response.revision);
        const loaded = await compareLatest();
        setNotice({ error: true, text: loaded
          ? '保存的持久性未能确认。请比对可读修订后决定下一步。'
          : '保存的持久性未能确认。请重试读取可读修订。' });
      } else if (error instanceof ApiError && error.status === 422) {
        setNotice({ error: true, text: error.response.code === 'asset-in-use'
          ? '素材仍被引用，解除引用后才能归档。'
          : '图片关联缺失。请选择可用素材后保存。' });
      } else if (error instanceof ApiError && error.status === 400) {
        const fields = error.response.fields?.map((path) => fieldNames[path.split('.').at(-1) ?? ''] ?? path);
        setNotice({ error: true, text: '请检查必填内容或格式。' + (fields?.length ? ' ' + [...new Set(fields)].join('、') : '') });
      } else {
        setNotice({ error: true, text: '保存未确认，本窗口编辑仍保留。请检查服务或读取最新修订。' });
      }
    } finally {
      setBusy(false);
    }
  }

  const keys = Object.keys(labels) as Section[];
  const collections = working?.collections;
  const assets = catalogue(records.map(({ id }) => id), working?.media.assets ?? []);
  const useBy = references(working?.media, collections?.projects ?? [], working?.entranceCover);
  const ai01ImageId = working?.media.artworks.find((work) => work.id === 'ai-01')?.image?.id;
  function updateAsset(asset: ManagedAsset) {
    if (!working) return;
    const cover = working.entranceCover;
    const previous = assets.find((item) => item.id === asset.id);
    const media = { ...working.media, assets: [...working.media.assets.filter((item) => item.id !== asset.id), asset] };
    const replaced = previous && previous.contentId !== asset.contentId;
    const affected: string[] = [];
    const next = { ...working, media };
    if (replaced && cover?.source.kind === 'asset' && cover.source.id === asset.id) {
      next.entranceCover = { ...cover };
      delete next.entranceCover.aiMeta;
      delete next.entranceCover.photoMeta;
      delete next.entranceCover.dominantTint;
      delete next.entranceCover.placeholderNote;
      affected.push('首页封面');
    }
    if (replaced && ai01ImageId === asset.id) {
      media.artworks = media.artworks.map((work) => {
        if (work.id !== 'ai-01') return work;
        const updated = { ...work };
        delete updated.aiMeta;
        delete updated.photoMeta;
        return updated;
      });
      affected.push('ai-01');
    }
    edit(next);
    if (affected.length) setNotice({ error: false, text: '已清除' + affected.join('和') + '的旧图档案及提示词公开许可。可撤销上一步。' });
  }
  const currentItems = isCollection(section) && collections ? collections[section] : [];
  const active = currentItems.filter((item) => !item.archived);
  const submit = (event: FormEvent) => { event.preventDefault(); if (dirty && !conflict) void save(); };
  return <div className={styles.shell}>
    <aside className={styles.rail}>
      <div className={styles.brand}>Between Frames <span>Studio</span></div>
      <nav aria-label="内容栏目" className={styles.navigation}>
        {keys.map((key) => <button type="button" key={key} aria-current={section === key ? 'page' : undefined} onClick={() => setSection(key)}>
          {labels[key]}{isCollection(key) && collections && <small>{collections[key].filter((item) => !item.archived).length}</small>}
        </button>)}
      </nav>
    </aside>
    <main className={styles.main}>
      <form onSubmit={submit} aria-label="网站草稿">
        <header className={styles.masthead}>
          <div><p className={styles.kicker}>网站内容</p><h1>{labels[section]}</h1></div>
          {(section !== 'release' && (section !== 'media' || dirty)) && <div className={styles.toolbar}>
            <span role="status" className={dirty ? styles.dirty : styles.quiet}>{busy ? '正在处理' : dirty ? '有未保存修改' : saved ? '草稿已同步' : '等待连接'}</span>
            <button type="button" disabled={busy || undoStack.length === 0} onClick={undo}>撤销上一步</button>
            <button type="button" disabled={busy} onClick={() => void reload(true)}>读取最新</button>
            <button type="submit" className={styles.primary} disabled={!dirty || busy || conflict}>保存草稿</button>
          </div>}
        </header>
        {workspace && section !== 'media' && section !== 'release' && section !== 'history' && <div className={styles.metrics}>
          <span>访客馆藏 <strong>{workspace.publishedArtworkCount}</strong></span>
          {section !== 'profile' && section !== 'settings' && <>
            <span>在编 <strong>{active.length}</strong></span>
            <span>公开候选 <strong>{active.filter((item) => item.public).length}</strong></span>
            <span>已归档 <strong>{currentItems.length - active.length}</strong></span>
          </>}
          {(section === 'projects' || section === 'experiences') && <span className={styles.pill}>随公开候选更新</span>}
        </div>}
        {notice && <div role={notice.error ? 'alert' : 'status'} className={notice.error ? styles.error : styles.success}>{notice.text}</div>}
        {working && conflict && !remote && <section className={styles.conflict} aria-label="草稿冲突">
          <button type="button" disabled={busy} onClick={() => void retryComparison()}>重试读取对照草稿</button>
        </section>}
        {working && remote && <section className={styles.conflict} aria-label="草稿冲突">
          <h2>比对修订</h2>
          <details><summary>展开两份草稿</summary>
            <div className={styles.compare}>
              <div><h3>本窗口</h3><pre>{JSON.stringify(working, null, 2)}</pre></div>
              <div><h3>最新修订</h3><pre>{JSON.stringify(remote, null, 2)}</pre></div>
            </div>
          </details>
          <div className={styles.toolbar}>
            {remote.revision === uncertainRevision ? (
              <button type="button" disabled={busy} onClick={() => {
                apply(remote);
                setNotice({ error: true, text: '已采纳读回的修订。此前的磁盘持久性仍未确认。' });
              }}>采纳可读修订</button>
            ) : <>
              <button type="button" disabled={busy} onClick={() => {
                if (window.confirm('用最新修订替换本窗口未保存的编辑？')) { apply(remote); setNotice(undefined); }
              }}>载入最新修订</button>
              <button type="button" disabled={busy} className={styles.primary} onClick={() => {
                if (window.confirm('确认用本窗口的内容覆盖最新草稿？')) void save(remote.revision);
              }}>用本窗口内容重试</button>
            </>}
          </div>
        </section>}
        {saved && <div hidden={section !== 'history'}>
          <HistoryPanel active={section === 'history'} token={token} revision={saved.revision}
            blocked={busy || dirty || conflict} onActivity={setBusy} onRestore={(next) => {
              apply(next, workspace?.artworkDrafts ?? [], workspace?.siteCopy ?? defaultSiteCopy);
              setNotice(undefined);
              void api<MediaRecord[]>('/api/media', token).then(setRecords).catch(() => {});
            }} />
        </div>}
        {saved && <div hidden={section !== 'release'}>
          <ReleasePanel token={token} revision={saved.revision}
            onApplied={async () => setWorkspace(await api<Workspace>('/api/workspace', token))}
            savedCover={saved.entranceCover === undefined ? workspace?.entranceCover : saved.entranceCover} unsaved={dirty || busy || conflict} />
        </div>}
        {section === 'settings' && workspace && <Settings workspace={workspace} backup={backup} backupError={backupError}
          busy={busy || conflict} saving={openingVisitor} visitorUrl={visitorUrl}
          refresh={() => void refreshBackup()} restore={(revision) => void restore(revision)} openVisitor={() => void openVisitor()} />}
        <MediaPanel token={token} visible={section === 'media'} onRecords={setRecords}>
          {working && <fieldset disabled={busy} className={styles.editor}>
            <legend className={styles.srOnly}>素材库</legend>
            <AssetManager token={token} assets={assets} records={records} useBy={useBy} ai01ImageId={ai01ImageId} change={updateAsset} />
          </fieldset>}
        </MediaPanel>
        {working && section !== 'settings' && section !== 'media' && section !== 'release' && section !== 'history' && <fieldset disabled={busy} className={styles.editor}>
          <legend className={styles.srOnly}>{labels[section]}</legend>
          {section === 'profile' ? <>
              <Attachment label="个人头像" value={working.media.avatar} assets={assets}
                change={(avatar) => edit({ ...working, media: { ...working.media, avatar } })} />
              <ProfileEditor profile={working.profile} change={(profile) => edit({ ...working, profile })} />
            </> : section === 'artworks' ? <ArtworkEditor token={token} works={working.media.artworks} assets={assets}
              change={(artworks) => edit({ ...working, media: { ...working.media, artworks } })} />
            : section === 'pages' ? <PageCopyEditor site={working.site} change={(site) => edit({ ...working, site })}>
              <EntranceCoverEditor cover={working.entranceCover} baseline={workspace?.entranceCover}
                legacyAi01={workspace?.legacyAi01} visible={working.site.visible}
                works={working.media.artworks} assets={assets} records={records} token={token}
                materialize={materializeCover} materializeBlocked={busy || conflict}
                change={(entranceCover, artworks) => edit({
                  ...working, entranceCover, ...(artworks ? { media: { ...working.media, artworks } } : {}),
                })} />
            </PageCopyEditor>
            : <CollectionEditor key={section} kind={section} entries={working.collections[section]} assets={assets}
              change={(entries) => edit({ ...working, collections: { ...working.collections, [section]: entries } })} />}
        </fieldset>}
      </form>
    </main>
  </div>;
}

