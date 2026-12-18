import { useEffect, useState } from 'react';
import type { ManagedAsset, MediaUse } from '../content/media-content.ts';
import type { MediaRecord } from '../media/records.ts';
import type { references } from '../content/media-content.ts';
import styles from './Studio.module.css';

export function AssetSelect({ label, id, assets, change, placeholder }: {
  label: string; id?: string; assets: ManagedAsset[]; change: (id: string) => void; placeholder?: string;
}) {
  const available = assets.filter((asset) => !asset.archived);
  const current = assets.find((asset) => asset.id === id);
  return <label className={styles.field}><span>{label}</span>
    <select value={id ?? ''} onChange={(event) => change(event.target.value)}>
      <option value="" disabled={!!placeholder}>{placeholder ?? '未关联'}</option>
      {current?.archived && <option value={current.id}>{current.label}（已归档）</option>}
      {available.map(({ id, label: name }) => <option key={id} value={id}>{name} · {id.slice(0, 8)}</option>)}
    </select>
  </label>;
}

export function Attachment({ label, value, assets, change }: {
  label: string; value?: MediaUse; assets: ManagedAsset[]; change: (value?: MediaUse) => void;
}) {
  const current = assets.find((asset) => asset.id === value?.id);
  return <div className={styles.attachment}>
    <AssetSelect label={label} id={value?.id} assets={assets} change={(id) =>
      change(id ? { id, alt: id === value?.id ? value.alt : undefined } : undefined)} />
    {value && <label className={styles.field}><span>{label}替代文字</span>
      <input value={value.alt ?? ''} placeholder={current?.alt || '使用素材默认替代文字'}
        onChange={(event) => change({ ...value, alt: event.target.value || undefined })} />
    </label>}
  </div>;
}

type ThumbnailProps = { token: string; alt: string } & (
  | { contentId: string; publicCoverKey?: never; legacyId?: never }
  | { publicCoverKey: string; contentId?: never; legacyId?: never }
  | { legacyId: string; contentId?: never; publicCoverKey?: never }
);

export function Thumbnail({ token, contentId, publicCoverKey, legacyId, alt }: ThumbnailProps) {
  const path = legacyId !== undefined ? '/api/workspace/artwork-thumbnail/' + encodeURIComponent(legacyId)
    : publicCoverKey !== undefined ? '/api/workspace/entrance-cover/display' : '/api/media/content/' + contentId + '/display';
  const imageKey = publicCoverKey ?? path;
  const [image, setImage] = useState<{ id: string; url: string }>();
  const [failed, setFailed] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    void fetch(path, {
      headers: { 'x-studio-request': '1', 'x-studio-session': token }, signal: controller.signal,
    }).then(async (response) => {
      const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
      if (!response.ok || !(mime === 'image/webp' || (legacyId !== undefined && mime === 'image/svg+xml'))) {
        throw new Error('Thumbnail unavailable');
      }
      const blob = await response.blob();
      if (!controller.signal.aborted) {
        url = URL.createObjectURL(blob);
        setFailed(undefined);
        setImage({ id: imageKey, url });
      }
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(imageKey);
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [token, path, imageKey, legacyId]);
  return <div className={styles.privateImage}>
    {image?.id === imageKey ? <img src={image.url} alt={alt} />
      : <span>{failed === imageKey ? '预览暂不可用' : '正在读取缩略图'}</span>}
  </div>;
}

const referenceLabels = { avatar: '个人头像', cover: '项目封面', screenshot: '项目截图', artwork: '作品图片', entranceCover: '首页封面' };
export function AssetManager({ token, assets, records, useBy, ai01ImageId, change }: {
  token: string; assets: ManagedAsset[]; records: MediaRecord[]; useBy: ReturnType<typeof references>; ai01ImageId?: string;
  change: (asset: ManagedAsset) => void;
}) {
  const [query, setQuery] = useState('');
  const [archived, setArchived] = useState(false);
  const [selected, pick] = useState('');
  const [replacement, setReplacement] = useState<{ forId: string; contentId: string }>();
  const search = query.trim().toLocaleLowerCase();
  const matching = assets.filter((asset) => asset.archived === archived && [asset.id, asset.contentId, asset.label, asset.alt]
    .some((value) => value.toLocaleLowerCase().includes(search)));
  const chosen = matching.find((item) => item.id === selected) ?? matching[0];
  const owners = useBy.filter((row) => row.id === chosen?.id);
  const affected = [owners.some((ref) => ref.kind === 'entranceCover') && '首页封面', chosen && chosen.id === ai01ImageId && 'ai-01'].filter(Boolean);
  const output = records.find((row) => row.id === chosen?.contentId);
  const update = (fields: Partial<ManagedAsset>) => { if (chosen) change({ ...chosen, ...fields }); };
  const to = replacement?.forId === chosen?.id ? replacement?.contentId : '';
  return <section className={styles.catalogue} aria-label="素材库">
    <div className={styles.listPanel}>
      <label className={styles.search}><span>搜索素材</span><input value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <div className={styles.listSwitch}>
        <button type="button" aria-pressed={!archived} onClick={() => setArchived(false)}>可用素材</button>
        <button type="button" aria-pressed={archived} onClick={() => setArchived(true)}>已归档</button>
      </div>
      <ul className={styles.recordList} aria-label="素材列表">{matching.map((asset) =>
        <li key={asset.id}><button type="button" aria-pressed={chosen?.id === asset.id} onClick={() => pick(asset.id)}>
          <span>{asset.label || asset.id.slice(0, 12)}</span>
          <small>{useBy.filter((ref) => ref.id === asset.id).length} 处引用</small>
        </button></li>)}
      </ul>
      {!matching.length && <p className={styles.muted}>没有符合条件的素材。</p>}
    </div>
    {chosen && <div className={styles.recordEditor}>
      <div className={styles.inlineHeader}>
        <div><h3>{chosen.label || chosen.id.slice(0, 12)}</h3><span className={styles.recordId}>素材 ID {chosen.id}</span></div>
        {chosen.archived
          ? <button type="button" onClick={() => { update({ archived: false }); setArchived(false); pick(chosen.id); }}>恢复素材</button>
          : <button type="button" disabled={owners.length > 0} onClick={() => {
            if (owners.length || !window.confirm('归档此素材？之后可以恢复。')) return;
            update({ archived: true });
            setArchived(true);
            pick(chosen.id);
          }}>归档素材</button>}
      </div>
      <Thumbnail token={token} contentId={chosen.contentId} alt={chosen.alt} />
      {output && <p className={styles.muted}>网页图 {output.display.width} × {output.display.height} · 大图 {output.full.width} × {output.full.height}</p>}
      <div className={styles.formGrid}>
        <label className={styles.field}><span>素材名称</span><input value={chosen.label}
          onChange={(event) => update({ label: event.target.value })} /></label>
        <label className={styles.field}><span>默认替代文字</span><input value={chosen.alt}
          onChange={(event) => update({ alt: event.target.value })} /></label>
      </div>
      <h4>引用位置</h4>
      {owners.length ? <ul className={styles.references}>{owners.map((ref, index) =>
        <li key={index}>{referenceLabels[ref.kind]}{ref.owner ? ' · ' + ref.owner : ''}</li>)}</ul>
        : <p className={styles.muted}>当前没有引用。</p>}
      {!chosen.archived && <>
        {owners.length > 0 && <p className={styles.muted}>此素材仍被引用，解除引用后才能归档。</p>}
        <div className={styles.toolbar}>
          <label className={styles.field}><span>替换为已导入的图片</span>
            <select value={to ?? ''} onChange={(event) => setReplacement({ forId: chosen.id, contentId: event.target.value })}>
              <option value="">选择替换图片</option>
              {records.filter((row) => row.id !== chosen.contentId).map((row) =>
                <option key={row.id} value={row.id}>{assets.find((asset) => asset.id === row.id && asset.contentId === row.id)?.label || row.id.slice(0, 12)} · {row.display.width} × {row.display.height}</option>)}
            </select>
          </label>
          <button type="button" disabled={!to} onClick={() => {
            if (to && window.confirm('替换图片并保留素材 ID 和 ' + owners.length + ' 处引用？' +
              (affected.length ? '\n此次替换会清除' + affected.join('和') + '的 AI 和摄影档案及提示词公开许可。' : ''))) {
              update({ contentId: to });
              setReplacement(undefined);
            }
          }}>替换图片</button>
        </div>
      </>}
    </div>}
  </section>;
}
