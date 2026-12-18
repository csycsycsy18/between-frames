import { useState } from 'react';
import { coverPromptNotice } from './editor-model.ts';
import type { SiteCopy } from '../../../src/content/site-copy.ts';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import sanctuarySvg from '../../../public/artworks/placeholders/ai-sanctuary-3x4.svg?raw';
import type { ArtworkDraft, EntranceCoverDraft, ManagedAsset } from '../content/media-content.ts';
import type { MediaRecord } from '../media/records.ts';
import { AssetSelect, Thumbnail } from './AssetManager.tsx';
import styles from './Studio.module.css';

const sanctuaryPath = '/artworks/placeholders/ai-sanctuary-3x4.svg';
const fields = [['title', '封面标题'], ['subtitle', '封面副标题'], ['description', '封面说明'], ['alt', '封面替代文字']] as const;

function pick<T extends object, K extends keyof T>(value: T, keys: readonly K[]): Pick<T, K> {
  return Object.fromEntries(keys.filter((key) => value[key] !== undefined).map((key) => [key, value[key]])) as Pick<T, K>;
}

type CoverFields = Omit<EntranceCoverDraft, 'source'>;

function copyFields(work: ArtworkDraft | ArtworkItem, alt: string, publicSource: boolean): CoverFields {
  const cover: CoverFields = {
    ...pick(work, ['title', 'subtitle', 'description', 'catalogNumber', 'categoryBadge', 'createdAt', 'category', 'frameVariant', 'aspectRatio']),
    alt,
  };
  if (work.category === 'ai-art' && work.aiMeta) {
    cover.aiMeta = pick(work.aiMeta, ['generator', 'model', 'themeTag', 'aspectSpec', 'publicPromptVisible',
      'seed', 'steps', 'sampler', 'cfgScale', 'generatedAt', 'curatorNote']);
    if (!publicSource) delete cover.aiMeta.publicPromptVisible;
    if (cover.aiMeta.publicPromptVisible === true) Object.assign(cover.aiMeta, pick(work.aiMeta, ['prompt', 'negativePrompt']));
  }
  if (work.category === 'photography' && work.photoMeta) {
    cover.photoMeta = pick(work.photoMeta, ['capturedAt', 'location', 'story', 'camera', 'lens', 'focalLength',
      'aperture', 'shutterSpeed', 'iso', 'lensOrFocal', 'photographerNote']);
  }
  return cover;
}

// Studio's image policy permits blob URLs. Bundle only the known public Sanctuary plate.
function showSanctuary(img: HTMLImageElement | null) {
  if (!img) return;
  const url = URL.createObjectURL(new Blob([sanctuarySvg], { type: 'image/svg+xml' }));
  img.src = url;
  return () => URL.revokeObjectURL(url);
}

const aspectPresets = [['3:4', 3/4], ['4:5', 4/5], ['1:1', 1], ['16:9', 16/9], ['3:2', 3/2], ['2:3', 2/3]] as const;

type Tone = EntranceCoverDraft['category'];

function CoverAssetPicker({ id, currentTone = 'photography', assets, records, change }: Pick<Props, 'assets' | 'records' | 'change'> & {
  id?: string; currentTone?: Tone;
}) {
  const [tone, setTone] = useState<Tone>();
  function select(assetId: string) {
    const asset = assets.find((item) => item.id === assetId && !item.archived);
    const image = records.find((record) => record.id === asset?.contentId)?.display;
    if (!asset || !image) return;
    const ratio = image.width / image.height;
    const distance = (preset: number) => Math.abs(Math.log(ratio / preset));
    const [aspectRatio] = aspectPresets.reduce((best, next) => distance(next[1]) < distance(best[1]) ? next : best);
    change({
      source: { kind: 'asset', id: asset.id }, title: asset.label.trim() || '首页封面', subtitle: '', description: '',
      alt: asset.alt, category: tone ?? currentTone, frameVariant: 'hero-museum', aspectRatio,
      catalogNumber: 'COVER · 01', categoryBadge: '首页封面', createdAt: '—',
    });
    setTone(undefined);
  }
  return <>
    <div className={styles.formGrid}>
      <AssetSelect label="封面图库素材" id={id} assets={assets} change={select} placeholder="选择图库素材" />
      <label className={styles.field}><span>新图画框色调</span>
        <select value={tone ?? currentTone} onChange={(event) => setTone(event.target.value as Tone)}>
          <option value="photography">暖色</option><option value="ai-art">冷色</option>
        </select>
      </label>
    </div>
    <p className={styles.muted}>换图会清除上一张图的档案、提示词和公开许可。</p>
  </>;
}

interface Props {
  cover?: EntranceCoverDraft | null;
  baseline?: ArtworkItem | null;
  legacyAi01?: ArtworkItem;
  visible: SiteCopy['visible'];
  assets: ManagedAsset[];
  records: MediaRecord[];
  works: ArtworkDraft[];
  token: string;
  materialize: (legacyId?: 'ai-01') => Promise<EntranceCoverDraft | undefined>;
  materializeBlocked: boolean;
  change: (cover: EntranceCoverDraft | null, artworks?: ArtworkDraft[]) => void;
}

function isSanctuary(art?: ArtworkItem | null) {
  return art?.image.display === sanctuaryPath && art.image.full === sanctuaryPath;
}

function publicAppearance(work: ArtworkItem) {
  return { dominantTint: work.image.dominantTint, ...pick(work, ['placeholderNote']) };
}

function matchesImage(work: ArtworkItem, record: MediaRecord) {
  return work.image.display === '/media/studio/' + record.display.sha256 + '.webp' &&
    work.image.full === '/media/studio/' + record.full.sha256 + '.webp';
}

function matchingSource(art: ArtworkItem | null | undefined, assets: ManagedAsset[], records: MediaRecord[]): EntranceCoverDraft['source'] | undefined {
  if (!art) return;
  if (isSanctuary(art)) return { kind: 'sanctuary' };
  const matching = records.filter((record) => matchesImage(art, record));
  const ids = new Set(matching.map(({ id }) => id));
  const matches = assets.filter((asset) => !asset.archived && ids.has(asset.contentId));
  if (matches.length === 1) return { kind: 'asset', id: matches[0].id };
}

function fallbackArtwork(works: ArtworkDraft[], visible: SiteCopy['visible']) {
  const shown = works.filter((work) => work.public && !work.archived && visible[work.category]).sort((a, b) => a.order - b.order);
  return shown.find((work) => work.featuredInEntrance) ?? shown[0];
}

function LegacyPreview({ work, assets, records, token, legacyAi01 }: Pick<Props, 'assets' | 'records' | 'token' | 'legacyAi01'> & { work: ArtworkDraft }) {
  if (work.image) {
    const asset = assets.find((item) => item.id === work.image?.id);
    if (asset) return <Thumbnail token={token} contentId={asset.contentId} alt={work.image.alt || asset.alt || work.title} />;
  } else {
    if (work.id === 'ai-01' && (work.legacySource === 'sanctuary' || (work.legacyId === 'ai-01' && isSanctuary(legacyAi01)))) {
      return <div className={styles.privateImage}><img ref={showSanctuary} alt={work.title} /></div>;
    }
    if (work.legacyId === 'ai-01' && legacyAi01?.id === 'ai-01') {
      const source = matchingSource(legacyAi01, assets, records);
      const asset = source?.kind === 'asset' ? assets.find((item) => item.id === source.id) : undefined;
      if (asset) return <Thumbnail token={token} contentId={asset.contentId} alt={legacyAi01.image.alt || work.title} />;
    }
    if (work.legacyId) return <Thumbnail token={token} legacyId={work.legacyId} alt={work.title} />;
  }
  return <p className={styles.muted}>当前作品的缩略图暂不可用。</p>;
}

export function EntranceCoverEditor({ cover, baseline, legacyAi01, visible, assets, records, works, token, change, materialize, materializeBlocked }: Props) {
  const inherited = cover === undefined ? baseline : undefined;
  const fallback = cover === undefined && baseline === undefined ? fallbackArtwork(works, visible) : undefined;
  const inheritedSource = matchingSource(inherited, assets, records);
  const editable = cover ?? (inherited && inheritedSource
    ? { ...copyFields(inherited, inherited.image.alt ?? '', true), ...publicAppearance(inherited), source: inheritedSource } : undefined);
  const displayed = editable ?? inherited;
  const alt = editable?.alt ?? inherited?.image.alt ?? '';
  const selectedId = editable?.source.kind === 'asset' ? editable.source.id : undefined;
  const contentId = assets.find((asset) => asset.id === selectedId)?.contentId;

  const old = works.find((item) => item.id === 'ai-01' && !item.archived);
  const originalAsset = old?.image && assets.find((asset) => !asset.archived && asset.id === old.image?.id);
  const legacy = old && !old.image && old.legacyId === 'ai-01' && legacyAi01?.id === 'ai-01' ? legacyAi01 : undefined;
  const legacySource = old?.legacySource === 'sanctuary' ? { kind: 'sanctuary' } as const : matchingSource(legacy, assets, records);
  const originalSource = old?.image ? originalAsset && { kind: 'asset' as const, id: originalAsset.id } : legacySource;
  const managedPath = /^\/media\/studio\/[a-f0-9]{64}\.webp$/u;
  const needsCopy = !originalSource && legacy && managedPath.test(legacy.image.display) && managedPath.test(legacy.image.full);
  async function convert() {
    if (!old || materializeBlocked || (!originalSource && !needsCopy)) return;
    const alt = old.image?.alt?.trim() || originalAsset?.alt || legacy?.image.alt || old.title;
    const fields = { ...copyFields(old, alt, old.public === true), catalogNumber: 'COVER · 01', categoryBadge: '首页封面' };
    const copyNotice = needsCopy ? '本次会把已公开的图片保全为私有素材。撤销草稿编辑后，素材仍保留在图库。\n' : '';
    if (!window.confirm('将 ai-01「' + old.title + '」设为首页封面，并归档馆藏里的这件作品？\n' + copyNotice + coverPromptNotice(fields))) return;
    const retained = originalSource ? undefined : await materialize('ai-01');
    const source = originalSource ?? retained?.source;
    if (!source || (needsCopy && source.kind !== 'asset')) return;
    const published = legacyAi01?.id === old.id ? legacyAi01 : undefined;
    const sameImage = source.kind === 'sanctuary' ? isSanctuary(published) : !!published &&
      (old.image ? records.some((rec) => rec.id === originalAsset?.contentId && matchesImage(published, rec)) : !!legacy);
    const appearance = published && sameImage ? publicAppearance(published) :
      old.image && published && old.legacyId === old.id ? { dominantTint: published.image.dominantTint } : {};
    const archived = { ...old, archived: true };
    if (source.kind === 'asset') {
      archived.image = { id: source.id, alt };
      delete archived.legacyId;
      delete archived.legacySource;
    } else {
      archived.legacyId = 'ai-01';
      archived.legacySource = 'sanctuary';
    }
    change({ ...fields, ...appearance, ...(retained && pick(retained, ['dominantTint', 'placeholderNote'])), source }, works.map((item) => item.id === old.id ? archived : item));
  }

  const status = cover === undefined
    ? baseline === undefined ? '沿用旧版首页展示 · ' + (fallback?.title || '无可展示作品') : baseline === null ? '沿用公开版本 · 无封面' : '沿用公开版本 · ' + baseline.title
    : cover === null ? '草稿已明确清空封面' : '使用草稿封面';
  return <section className={styles.entranceCover} aria-labelledby="entrance-cover-title">
    <div className={styles.inlineHeader}>
      <h3 id="entrance-cover-title">首页封面</h3>
      <span role="status" className={styles.quiet}>{status}</span>
    </div>
    {fallback && <LegacyPreview work={fallback} legacyAi01={legacyAi01} assets={assets} records={records} token={token} />}
    {displayed && (editable?.source.kind === 'sanctuary'
      ? <div className={styles.privateImage}><img ref={showSanctuary} alt={alt || displayed.title} /></div>
      : inherited ? <Thumbnail token={token} publicCoverKey={inherited.image.display} alt={alt || displayed.title} />
        : contentId ? <Thumbnail token={token} contentId={contentId} alt={alt || displayed.title} />
        : <p className={styles.muted}>当前图片的缩略图暂不可用。</p>)}
    <CoverAssetPicker key={selectedId ?? inherited?.image.display ?? editable?.source.kind ?? 'empty'} id={selectedId} currentTone={displayed?.category} assets={assets} records={records} change={change} />
    {!assets.some((asset) => !asset.archived) && <p className={styles.muted}>可在「素材库」导入图片后选用。</p>}
    {displayed && <>
      {!editable && inherited && <div>
        <button type="button" disabled={materializeBlocked} onClick={async () => {
          const retained = await materialize();
          if (retained) change(retained);
        }}>使用当前公开封面编辑</button>
        <p className={styles.muted}>将当前公开图像保全为私有素材。保存草稿后，编辑才会写入修订。</p>
      </div>}
      <p>{coverPromptNotice(displayed)}</p>
      {editable?.aiMeta?.publicPromptVisible === true && <button type="button" className={styles.action} onClick={() => {
        const aiMeta = { ...editable.aiMeta, publicPromptVisible: false };
        delete aiMeta.prompt;
        delete aiMeta.negativePrompt;
        change({ ...editable, aiMeta });
      }}>撤销封面提示词公开许可</button>}
      <div className={styles.formGrid}>{fields.map(([key, label]) => {
        const value = key === 'alt' ? alt : displayed[key];
        const update = (text: string) => { if (editable) change({ ...editable, [key]: text }); };
        return <label key={key} className={key === 'description' ? styles.wideField : styles.field}><span>{label}</span>
          {key === 'description'
            ? <textarea rows={3} maxLength={12000} value={value} readOnly={!editable} onChange={(event) => update(event.target.value)} />
            : <input maxLength={key === 'title' ? 160 : 12000} value={value} readOnly={!editable} onChange={(event) => update(event.target.value)} />}
        </label>;
      })}</div>
    </>}
    <div className={styles.toolbar}>
      <button type="button" onClick={() => change(null)} disabled={cover === null}>清空首页封面</button>
      {old && <button type="button" onClick={convert} disabled={materializeBlocked || (!originalSource && !needsCopy)}>将 ai-01 转为首页封面并归档</button>}
    </div>
    {old && !originalSource && !needsCopy && <p className={styles.muted}>ai-01 的原图暂不可用，无法转换。</p>}
  </section>;
}
