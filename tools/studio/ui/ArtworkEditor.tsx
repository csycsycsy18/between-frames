import { useState } from 'react';
import type { ArtworkDraft, ManagedAsset } from '../content/media-content.ts';
import { Attachment, Thumbnail } from './AssetManager.tsx';
import styles from './Studio.module.css';

const titles = [
  ['title', '作品标题'], ['subtitle', '副标题'], ['catalogNumber', '档案编号'], ['categoryBadge', '展区徽标'], ['createdAt', '创作日期'],
] as const;
const aiText = [
  ['generator','生成工具'], ['model','模型'], ['themeTag','主题标签'], ['aspectSpec','原始规格'],
  ['sampler','采样器'], ['generatedAt','生成日期'], ['curatorNote','策展笔记'],
] as const;
const photoText = [
  ['capturedAt','拍摄时间'], ['location','公开地点'], ['camera','相机'], ['lens','镜头'],
  ['focalLength','焦距'], ['aperture','光圈'], ['shutterSpeed','快门'], ['iso','ISO'],
  ['lensOrFocal','画框参数摘要'], ['photographerNote','摄影笔记'],
] as const;
const zones = [['ai-art','AI 插画'], ['photography','摄影']] as const;
const frames = [['hero-museum','主展画框'], ['salon-compact','紧凑画框'], ['collector-mat','收藏画框']] as const;
const aspects = ['3:4','4:5','1:1','16:9','3:2','2:3'] as const;
const spans = [['compact','紧凑'],['medium','中等'],['wide','宽幅'],['hero','主展']] as const;
const offsets = [['none','无偏移'],['up-sm','略向上'],['down-sm','略向下'],['down-md','向下']] as const;

function Text({ label, value, update, multiline, number }: {
  label: string; value?: string | number; update: (value: string) => void; multiline?: boolean; number?: boolean;
}) {
  return <label className={multiline ? styles.wideField : styles.field}><span>{label}</span>
    {multiline ? <textarea rows={3} value={value ?? ''} onChange={(e) => update(e.target.value)} />
      : <input type={number ? 'number' : 'text'} value={value ?? ''} onChange={(e) => update(e.target.value)} />}
  </label>;
}

function Choice<T extends string>({ label, value, options, update }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; update: (value: T) => void;
}) {
  return <label className={styles.field}><span>{label}</span>
    <select value={value} onChange={(e) => update(e.target.value as T)}>
      {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select>
  </label>;
}

function Flag({ label, checked, change }: { label: string; checked: boolean; change: (value: boolean) => void }) {
  return <label><input type="checkbox" checked={checked} onChange={(e) => change(e.target.checked)} /> {label}</label>;
}

function ArchiveFields({ work, change }: { work: ArtworkDraft; change: (work: ArtworkDraft) => void }) {
  const ai = work.aiMeta ?? {};
  const photo = work.photoMeta ?? {};
  const updateAi = (fields: Partial<NonNullable<ArtworkDraft['aiMeta']>>) => change({ ...work, aiMeta: { ...ai, ...fields } });
  const updatePhoto = (fields: Partial<NonNullable<ArtworkDraft['photoMeta']>>) => change({ ...work, photoMeta: { ...photo, ...fields } });
  return <details className={styles.archiveFields}>
    <summary>{work.category === 'ai-art' ? 'AI 作品档案' : '摄影档案'}</summary>
    <div className={styles.formGrid}>
      {work.category === 'ai-art' ? <>
        {aiText.map(([key, label]) => <Text key={key} label={label} value={ai[key]} update={(value) => updateAi({ [key]: value || undefined })} />)}
        <Text label="种子" value={ai.seed} update={(seed) => updateAi({ seed: seed || undefined })} />
        <Text label="步数" number value={ai.steps} update={(steps) => updateAi({ steps: steps ? Number(steps) : undefined })} />
        <Text label="引导强度" number value={ai.cfgScale} update={(cfgScale) => updateAi({ cfgScale: cfgScale ? Number(cfgScale) : undefined })} />
        <Text label="正向提示词" multiline value={ai.prompt} update={(prompt) => updateAi({ prompt })} />
        <Text label="负向提示词" multiline value={ai.negativePrompt} update={(negativePrompt) => updateAi({ negativePrompt })} />
        <div className={styles.options}><Flag label="允许提示词进入公开候选" checked={ai.publicPromptVisible ?? false}
          change={(publicPromptVisible) => updateAi({ publicPromptVisible })} /></div>
      </> : <>
        {photoText.map(([key, label]) => <Text key={key} label={label} value={photo[key]} update={(value) => updatePhoto({ [key]: value || undefined })} />)}
        <Text label="照片故事" multiline value={photo.story} update={(story) => updatePhoto({ story })} />
      </>}
    </div>
  </details>;
}

export function ArtworkEditor({ works, assets, token, change }: {
  works: ArtworkDraft[]; assets: ManagedAsset[]; token: string; change: (value: ArtworkDraft[]) => void;
}) {
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const [archived, setArchived] = useState(false);
  const matching = works.filter((work) => work.archived === archived && work.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
    .sort((a, b) => a.order - b.order);
  const work = matching.find((item) => item.id === selected) ?? matching[0];
  const asset = assets.find((item) => item.id === work?.image?.id);
  const update = (next: ArtworkDraft) => change(works.map((item) => item.id === next.id ? next : item));
  const set = (fields: Partial<ArtworkDraft>) => { if (work) update({ ...work, ...fields }); };
  function create() {
    const id = crypto.randomUUID();
    change([...works, {
      id, title: '', subtitle: '', description: '', createdAt: '', catalogNumber: '', categoryBadge: '',
      category: 'ai-art', frameVariant: 'salon-compact', aspectRatio: '3:4',
      order: Math.max(-1, ...works.map((item) => item.order)) + 1,
      archived: false, public: false, featuredInEntrance: false, featuredInAtrium: false,
    }]);
    setArchived(false); setQuery(''); setSelected(id);
  }
  return <div className={styles.collection}>
    <div className={styles.listPanel}>
      <label className={styles.search}><span>搜索作品</span><input value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <div className={styles.listSwitch}>
        <button type="button" onClick={create}>新增作品</button>
        <button type="button" aria-pressed={!archived} onClick={() => setArchived(false)}>在编 {works.filter((w) => !w.archived).length}</button>
        <button type="button" aria-pressed={archived} onClick={() => setArchived(true)}>已归档 {works.filter((w) => w.archived).length}</button>
      </div>
      <ul className={styles.recordList} aria-label="作品列表">{matching.map((item) => <li key={item.id}>
        <button type="button" onClick={() => setSelected(item.id)} aria-pressed={work?.id === item.id}>
          <span>{item.title || '未命名作品'}</span><small>{item.category === 'ai-art' ? 'AI 插画' : '摄影'} · {item.public ? '公开候选' : '私有草稿'}</small>
        </button>
      </li>)}</ul>
      {!matching.length && <p className={styles.muted}>没有符合条件的作品。</p>}
    </div>
    {work && <div className={styles.recordEditor}>
      <div className={styles.inlineHeader}>
        <div><h3>{work.title || '新作品'}</h3><span className={styles.recordId}>作品 ID {work.id}</span></div>
        <button type="button" onClick={() => {
          set({ archived: !work.archived }); setArchived(!work.archived); setSelected(work.id);
        }}>{work.archived ? '恢复作品' : '归档作品'}</button>
      </div>
      {!work.archived && <>
        <div className={styles.formGrid}>
          {titles.map(([key, label]) => <Text key={key} label={label} value={work[key]} update={(value) => set({ [key]: value })} />)}
          <Choice label="展区" value={work.category} options={zones} update={(category) => set({ category })} />
          <Choice label="画框规格" value={work.frameVariant} options={frames} update={(frameVariant) => set({ frameVariant })} />
          <Choice label="画幅" value={work.aspectRatio} options={aspects.map((key) => [key, key] as const)} update={(aspectRatio) => set({ aspectRatio })} />
          <Text label="展陈顺序" number value={work.order} update={(order) => set({ order: Number(order) })} />
          <Text label="作品介绍" multiline value={work.description} update={(description) => set({ description })} />
          <Attachment label="作品图片" value={work.image} assets={assets} change={(image) => set({ image })} />
          {work.legacyId && !work.image && <p className={styles.muted}>沿用现有访客作品图片。</p>}
          <div className={styles.options}>
            <Flag label="首页精选" checked={work.featuredInEntrance} change={(featuredInEntrance) => set({ featuredInEntrance })} />
            <Flag label="中庭精选" checked={work.featuredInAtrium} change={(featuredInAtrium) => set({ featuredInAtrium })} />
            <Flag label="纳入公开候选" checked={work.public} change={(value) => set({ public: value })} />
          </div>
        </div>
        {asset && <Thumbnail token={token} contentId={asset.contentId} alt={work.image?.alt ?? asset.alt} />}
        <details className={styles.archiveFields}>
          <summary>展陈布局</summary>
          <div className={styles.formGrid}>
            <Choice label="画框占位" value={work.spatialLayout?.colSpan ?? ''} options={([['', '自动'], ...spans] as const)}
              update={(colSpan) => set({ spatialLayout: colSpan ? { offsetY: 'none', depthLayer: 1, ...work.spatialLayout, colSpan } : undefined })} />
            {work.spatialLayout && <>
              <Choice label="垂直偏移" value={work.spatialLayout.offsetY} options={offsets}
                update={(offsetY) => set({ spatialLayout: { ...work.spatialLayout!, offsetY } })} />
              <Choice label="深度层" value={String(work.spatialLayout.depthLayer) as '1' | '2' | '3'} options={([['1','前层'],['2','中层'],['3','后层']] as const)}
                update={(depth) => set({ spatialLayout: { ...work.spatialLayout!, depthLayer: Number(depth) as 1 | 2 | 3 } })} />
            </>}
          </div>
        </details>
        <ArchiveFields work={work} change={update} />
      </>}
    </div>}
  </div>;
}
