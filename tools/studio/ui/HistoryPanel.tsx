import { useCallback, useEffect, useState } from 'react';
import type { Draft } from '../server/draft-store.ts';
import type { DraftDifference, HistoryEntry } from '../server/draft-history.ts';
import type { BackupPreview } from '../server/private-backup.ts';
import styles from './Studio.module.css';

type History = { current: string; previous?: string; entries: HistoryEntry[]; more: boolean; unavailable: number };
type Comparison = { before: string; after: string; changes: DraftDifference[] };

function Differences({ changes, before, after }: { changes: DraftDifference[]; before: string; after: string }) {
  if (!changes.length) return <p>两个版本的内容相同。</p>;
  return <ul className={styles.historyDifferences} aria-label="版本差异">
    {changes.map((change) => <li key={change.path}><details>
      <summary>{change.path} · {change.before === undefined ? '新增' : change.after === undefined ? '移除' : '修改'}</summary>
      <div className={styles.compare}>
        <div><h4>{before}</h4><pre>{change.before === undefined ? '无' : JSON.stringify(change.before, null, 2)}</pre></div>
        <div><h4>{after}</h4><pre>{change.after === undefined ? '无' : JSON.stringify(change.after, null, 2)}</pre></div>
      </div>
    </details></li>)}
  </ul>;
}

const labels = { save: '编辑前', restore: '恢复前', candidate: '生成或应用候选前' };

export function HistoryPanel({ active, token, revision, blocked, onRestore, onActivity }: {
  active: boolean; token: string; revision: string; blocked: boolean;
  onRestore: (draft: Draft) => void; onActivity: (busy: boolean) => void;
}) {
  const [history, setHistory] = useState<History>();
  const [compareFrom, setCompareFrom] = useState('');
  const [compareTo, setCompareTo] = useState('');
  const [comparison, setComparison] = useState<Comparison>();
  const [preview, setPreview] = useState<BackupPreview>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ error: boolean; text: string }>();
  const address = '/api/history';
  const request = useCallback(async (path = '', input?: unknown) => {
    const headers: Record<string, string> = { 'x-studio-request': '1', 'x-studio-session': token };
    let body: BodyInit | undefined;
    if (input instanceof File) {
      headers['content-type'] = 'application/octet-stream';
      body = input;
    } else if (input !== undefined) {
      headers['content-type'] = 'application/json';
      body = JSON.stringify(input);
    }
    const response = await fetch(address + path, { method: body === undefined ? 'GET' : 'POST', headers, body });
    if (!response.ok) {
      const result = await response.json() as { error?: string };
      throw new Error(result.error ?? '历史请求失败。');
    }
    return response;
  }, [token]);

  const load = useCallback(async (cursor?: string) => {
    const response = await request(cursor ? '?before=' + encodeURIComponent(cursor) : '');
    return await response.json() as History;
  }, [request]);

  useEffect(() => {
    if (!active || !token) return;
    let mounted = true;
    void load().then((value) => { if (mounted) setHistory(value); })
      .catch(() => { if (mounted) setNotice({ error: true, text: '暂时无法读取修订列表。' }); });
    return () => { mounted = false; };
  }, [active, load, revision, token]);

  async function run(action: () => Promise<void>, write = false) {
    if (busy) return;
    setBusy(true);
    if (write) onActivity(true);
    setNotice(undefined);
    try { await action(); }
    catch (error) { setNotice({ error: true, text: error instanceof Error ? error.message : '历史操作失败。' }); }
    finally {
      setBusy(false);
      if (write) onActivity(false);
    }
  }

  const versions = new Map<string, string>();
  for (const entry of history?.entries ?? []) {
    versions.set(entry.revision, new Date(entry.capturedAt).toLocaleString() + ' · ' + labels[entry.reason]);
  }
  if (history?.previous && !versions.has(history.previous)) versions.set(history.previous, '上一份有效草稿');
  if (history?.current) versions.set(history.current, '当前修订');
  const from = versions.has(compareFrom) ? compareFrom : history?.previous ?? history?.entries.find((entry) => entry.revision !== history.current)?.revision ?? '';
  const to = versions.has(compareTo) ? compareTo : history?.current ?? '';
  const canRestore = !blocked && history?.current === revision;
  const currentComparison = comparison?.before === from && comparison.after === to ? comparison : undefined;

  async function download(id: string, description: string) {
    const response = await request('/private-backup?revision=' + encodeURIComponent(id));
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = 'between-frames-private-' + id + '.bfs-backup';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ error: false, text: '已生成' + description + '的私有备份。' });
  }

  async function restored(response: Response) {
    const draft = await response.json() as Draft;
    onRestore(draft);
    setComparison(undefined);
    setPreview(undefined);
    setCompareFrom('');
    setCompareTo('');
    setNotice({ error: false, text: '已恢复为新修订 ' + draft.revision + '。' });
  }

  return <section className={styles.release} aria-label="草稿与历史">
    <section>
      <h2>版本比较</h2>
      <p>当前已保存修订 <code>{revision}</code></p>
      {history && history.current !== revision && <p role="status">其他窗口更新了草稿。应用恢复前请读取最新修订。</p>}
      {history?.unavailable ? <p role="status">{history.unavailable} 份历史修订无法读取。</p> : null}
      <div className={styles.historySelect}>
        <label>较早或待恢复修订 <select value={from} onChange={(event) => setCompareFrom(event.target.value)} disabled={busy}>
          <option value="">选择修订</option>
          {[...versions].map(([id, label]) => <option key={id} value={id}>{label} · {id}</option>)}
        </select></label>
        <label>对照修订 <select value={to} onChange={(event) => setCompareTo(event.target.value)} disabled={busy}>
          <option value="">选择修订</option>
          {[...versions].map(([id, label]) => <option key={id} value={id}>{label} · {id}</option>)}
        </select></label>
      </div>
      <div className={styles.toolbar}>
        <button type="button" disabled={busy || !from || !to || from === to} onClick={() => void run(async () => {
          const { changes } = await (await request('/compare', { before: from, after: to })).json() as { changes: DraftDifference[] };
          setComparison({ before: from, after: to, changes });
        })}>比较版本</button>
        <button type="button" disabled={busy} onClick={() => void run(async () => { setHistory(await load()); })}>刷新历史</button>
        {history?.more && <button type="button" disabled={busy} onClick={() => void run(async () => {
          const next = await load(history.entries.at(-1)?.revision);
          setHistory({ ...next, entries: [...new Map([...history.entries, ...next.entries].map((entry) => [entry.revision, entry])).values()] });
        })}>查看更多修订</button>}
        <button type="button" disabled={busy || !canRestore || !currentComparison || to !== revision || from === revision} onClick={() => {
          if (!window.confirm('恢复所选版本并生成新修订？当前已保存草稿会保留到历史中。')) return;
          void run(async () => { await restored(await request('/restore', { expectedRevision: revision, revision: from })); }, true);
        }}>恢复所选版本</button>
      </div>
      {currentComparison && <Differences changes={currentComparison.changes} before="所选修订" after="对照修订" />}
    </section>
    <section>
      <h2>私有备份</h2>
      <p>备份包含已保存的草稿、私有原图和派生图。请保存到仓库外的私有位置。</p>
      <div className={styles.toolbar}>
        <button type="button" disabled={busy} onClick={() => void run(() => download(revision, '当前修订'))}>导出当前私有备份</button>
        <button type="button" disabled={busy || !from || from === revision}
          onClick={() => void run(() => download(from, '所选历史修订'))}>导出所选版本备份</button>
        <label>导入私有备份 <input type="file" accept=".bfs-backup" disabled={busy} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (!file) return;
          setPreview(undefined);
          void run(async () => { setPreview(await (await request('/private-backup/stage', file)).json() as BackupPreview); });
        }} /></label>
      </div>
      {preview && <>
        <p>包内修订 <code>{preview.revision}</code>，备份于 {new Date(preview.createdAt).toLocaleString()}。</p>
        <p>首页封面：{preview.beforeSite.coverLabel} → {preview.afterSite.coverLabel}</p>
        <p>公开馆藏：{preview.beforeSite.artworkCount ?? '待核对'} → {preview.afterSite.artworkCount ?? '待核对'} 件。
          {!preview.beforeSite.includesAi01 && preview.afterSite.includesAi01 && '恢复后 ai-01 会重新出现在馆藏中。'}</p>
        <p>清单共 {preview.totalAssets} 项素材，将导入 {preview.addedAssets} 项，复用 {preview.totalAssets - preview.addedAssets} 项。</p>
        <Differences changes={preview.changes} before="当前草稿" after="包内草稿" />
        <button type="button" className={styles.primary} disabled={busy || !canRestore || preview.expectedRevision !== revision} onClick={() => {
          if (!window.confirm('确认恢复已校验的私有备份？当前草稿会保留，现有素材会保留。')) return;
          void run(async () => {
            await restored(await request('/private-backup/apply', { id: preview.id, expectedRevision: revision }));
          }, true);
        }}>确认恢复私有备份</button>
      </>}
      {blocked && <p>保存当前编辑或解决草稿冲突后可恢复。</p>}
    </section>
    {busy && <p role="status">正在处理历史或备份。</p>}
    {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? styles.error : styles.success}>{notice.text}</p>}
  </section>;
}
