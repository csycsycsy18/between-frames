import { useState } from 'react';
import type { ManagedAsset } from '../content/media-content.ts';
import { Attachment } from './AssetManager.tsx';
import type { CuratorProfile } from '../../../src/types/gallery.ts';
import type { CollectionKind, StudioEntry } from '../content/editor-content.ts';
import { copyEntry, moveEntry, newEntry, ordered } from './editor-model.ts';
import styles from './Studio.module.css';

const profileFields = [
  ['siteTitle', '站点名称'], ['tagline', '站点标语'], ['curatorName', '显示名'], ['curatorRole', '角色'],
  ['introLead', '简介'], ['philosophy', '创作理念'], ['dualPracticeEssay', '长篇自述'],
] as const;

function Field({ label, value, change, multiline = false, type = 'text' }: {
  label: string; value: string; change: (value: string) => void; multiline?: boolean; type?: string;
}) {
  return <label className={multiline ? styles.wideField : styles.field}>
    <span>{label}</span>
    {multiline
      ? <textarea value={value} rows={3} onChange={(event) => change(event.target.value)} />
      : <input type={type} value={value} onChange={(event) => change(event.target.value)} />}
  </label>;
}

export function ProfileEditor({ profile, change }: { profile: CuratorProfile; change: (value: CuratorProfile) => void }) {
  const set = <K extends keyof CuratorProfile>(key: K, value: CuratorProfile[K]) => change({ ...profile, [key]: value });
  return <div className={styles.formGrid}>
    {profileFields.map(([key, label], index) => <Field key={key} label={label} value={profile[key] ?? ''}
      multiline={index >= 4} change={(value) => set(key, value)} />)}
    <Field label="兴趣（每行一项）" value={profile.interests.join('\n')} multiline change={(value) => set('interests', value.split('\n'))} />
    <div className={styles.wideField}>
      <div className={styles.inlineHeader}><h3>技能分组</h3>
        <button type="button" onClick={() => set('techStack', [...profile.techStack, { category: '', items: [] }])}>新增分组</button>
      </div>
      {profile.techStack.map((group, index) => {
        const update = (value: CuratorProfile['techStack'][number]) => set('techStack', profile.techStack.map((item, at) => at === index ? value : item));
        return <div className={styles.skillGroup} key={index}>
          <Field label={'技能分组 ' + (index + 1)} value={group.category} change={(category) => update({ ...group, category })} />
          <Field label={'技能条目 ' + (index + 1) + '（每行一项）'} value={group.items.join('\n')} multiline
            change={(value) => update({ ...group, items: value.split('\n') })} />
          <button type="button" onClick={() => set('techStack', profile.techStack.filter((_, at) => at !== index))}>移除分组</button>
        </div>;
      })}
    </div>
  </div>;
}

const categories = [
  ['education', '教育'], ['competition', '竞赛'], ['certification', '认证'], ['internship', '实习'],
  ['open-source', '开源'], ['milestone', '里程碑'], ['other', '其他'],
] as const;
const statuses = [['planned', '计划中'], ['active', '进行中'], ['completed', '已完成']] as const;
const placements = [['profile', '个人资料'], ['project', '项目'], ['global', '全站']] as const;

function Select<T extends string>({ label, options, value, change }: {
  label: string; options: readonly (readonly [T, string])[]; value: T; change: (value: T) => void;
}) {
  return <label className={styles.field}><span>{label}</span><select value={value}
    onChange={(event) => change(event.target.value as T)}>
    {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select></label>;
}

function EntryEditor({ kind, entry, assets, change }: { kind: CollectionKind; entry: StudioEntry; assets: ManagedAsset[]; change: (value: StudioEntry) => void }) {
  const set = <K extends keyof StudioEntry>(key: K, value: StudioEntry[K]) => change({ ...entry, [key]: value });
  return <div className={styles.formGrid}>
    <Field label={kind === 'links' ? '链接名称' : '标题'} value={entry.title} change={(value) => set('title', value)} />
    {kind === 'projects' && <>
      <Field label="项目短名（小写字母、数字与连字符）" value={entry.slug ?? ''} change={(value) => set('slug', value)} />
      <Select label="项目状态" options={statuses} value={entry.status ?? 'planned'} change={(value) => set('status', value)} />
      <Field label="技术栈" value={entry.stack ?? ''} change={(value) => set('stack', value)} />
      <Field label="仓库链接" value={entry.href ?? ''} change={(value) => set('href', value || undefined)} />
    </>}
    {kind === 'experiences' && <>
      <Select label="经历类别" options={categories} value={entry.category ?? 'other'} change={(value) => set('category', value)} />
      <Field label="组织" value={entry.organization ?? ''} change={(value) => set('organization', value)} />
      <Field label="地点" value={entry.location ?? ''} change={(value) => set('location', value)} />
    </>}
    {kind === 'links' ? <>
      <Field label="链接地址" value={entry.href ?? ''} change={(href) => change({ ...entry, href, isPlaceholder: href === '' && entry.isPlaceholder })} />
      <Select label="展示位置" options={placements} value={entry.placement ?? 'profile'} change={(value) => set('placement', value)} />
    </> : <>
      <Field label="角色" value={entry.role ?? ''} change={(value) => set('role', value)} />
      <Field label="开始月份" type="month" value={entry.started ?? ''} change={(value) => set('started', value || undefined)} />
      <Field label="结束月份" type="month" value={entry.ended ?? ''} change={(value) => set('ended', value || undefined)} />
    </>}
    <Field label={kind === 'links' ? '说明' : '摘要'} value={entry.summary} change={(value) => set('summary', value)} multiline />
    {kind !== 'links' && <Field label="详细内容" value={entry.details} change={(value) => set('details', value)} multiline />}
    {kind === 'projects' && <div className={styles.wideField}>
      <h3>项目图片</h3>
      <Attachment label="项目封面" value={entry.cover} assets={assets} change={(cover) => set('cover', cover)} />
      {(entry.screenshots ?? []).map((image, index) => <div key={index} className={styles.screenshotRow}>
        <Attachment label={'截图 ' + (index + 1)} value={image} assets={assets} change={(updated) => {
          set('screenshots', (entry.screenshots ?? []).flatMap((item, at) => at === index ? updated ? [updated] : [] : [item]));
        }} />
      </div>)}
      <label className={styles.field}><span>添加项目截图</span>
        <select value="" disabled={(entry.screenshots?.length ?? 0) >= 24} onChange={(event) => {
          if (event.target.value) set('screenshots', [...(entry.screenshots ?? []), { id: event.target.value }]);
        }}>
          <option value="">选择已导入素材</option>
          {assets.filter((asset) => !asset.archived).map((asset) => <option key={asset.id} value={asset.id}>{asset.label}</option>)}
        </select>
      </label>
    </div>}
    <div className={styles.options}>
      <label><input type="checkbox" checked={entry.featured} onChange={(event) => set('featured', event.target.checked)} /> 精选</label>
      <label><input type="checkbox" checked={entry.public} onChange={(event) => set('public', event.target.checked)} /> 纳入公开候选</label>
    </div>
  </div>;
}

export function CollectionEditor({ kind, entries, assets, change }: {
  kind: CollectionKind; entries: StudioEntry[]; assets: ManagedAsset[]; change: (value: StudioEntry[]) => void;
}) {
  const [selected, select] = useState<string>();
  const [query, setQuery] = useState('');
  const [showArchived, setArchived] = useState(false);
  const sorted = ordered(entries);
  const active = sorted.filter((entry) => !entry.archived);
  const archived = sorted.length - active.length;
  const matching = sorted.filter((entry) => entry.archived === showArchived
    && entry.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const selectedEntry = matching.find((entry) => entry.id === selected) ?? matching[0];
  const entry = selectedEntry;
  const update = (value: StudioEntry) => change(entries.map((item) => item.id === value.id ? value : item));
  const append = (value: StudioEntry) => {
    change([...entries, { ...value, order: (sorted.at(-1)?.order ?? -1) + 1 }]);
    setArchived(false);
    setQuery('');
    select(value.id);
  };
  return <div className={styles.collection}>
    <div className={styles.listPanel}>
      <div className={styles.listTools}>
        <label className={styles.search}><span>搜索标题</span><input value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <button type="button" className={styles.action} onClick={() => append(newEntry(kind, crypto.randomUUID(), 0))}>新增条目</button>
      </div>
      <div className={styles.listSwitch}>
        <button type="button" aria-pressed={!showArchived} onClick={() => setArchived(false)}>在编 {active.length}</button>
        <button type="button" aria-pressed={showArchived} onClick={() => setArchived(true)}>已归档 {archived}</button>
      </div>
      <ul className={styles.recordList}>
        {matching.map((item) => <li key={item.id}><button type="button" aria-pressed={entry?.id === item.id} onClick={() => select(item.id)}>
          <span>{item.title || '未命名条目'}</span>
          <small>{item.archived ? '已归档' : item.public ? '公开候选' : '私有草稿'}{item.featured ? ' · 精选' : ''}</small>
        </button></li>)}
      </ul>
      {matching.length === 0 && <p className={styles.muted}>{query ? '没有符合搜索条件的条目。' : showArchived ? '暂无归档。' : '暂无条目。'}</p>}
    </div>
    {entry && <div className={styles.recordEditor}>
      <div className={styles.inlineHeader}><div><h3>{entry.title || '新条目'}</h3><span className={styles.recordId}>ID {entry.id}</span></div>
        <div className={styles.recordActions}>
          {entry.archived ? <button type="button" onClick={() => { update({ ...entry, archived: false }); setArchived(false); select(entry.id); }}>恢复</button>
            : <>
              <button type="button" disabled={active[0]?.id === entry.id} onClick={() => change(moveEntry(entries, entry.id, -1))}>上移</button>
              <button type="button" disabled={active.at(-1)?.id === entry.id} onClick={() => change(moveEntry(entries, entry.id, 1))}>下移</button>
              <button type="button" onClick={() => append(copyEntry(entry, kind, crypto.randomUUID()))}>复制</button>
              <button type="button" onClick={() => { update({ ...entry, archived: true }); setArchived(true); select(entry.id); }}>归档</button>
            </>}
        </div>
      </div>
      {entry.archived ? <p className={styles.muted}>恢复条目后即可继续编辑。</p> : <EntryEditor kind={kind} entry={entry} assets={assets} change={update} />}
    </div>}
  </div>;
}
