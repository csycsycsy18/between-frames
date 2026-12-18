import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { maxBatchFiles, maxConcurrentImports, maxFileBytes } from '../media/limits.ts';
import type { MediaRecord } from '../media/records.ts';
import styles from './Studio.module.css';

type Status = 'queued' | 'uploading' | 'processing' | 'saved' | 'duplicate' | 'error' | 'cancelled';
type Job = { id: string; file: File; status: Status; percent?: number; message?: string };
const statuses: Record<Status, string> = {
  queued: '等待导入', uploading: '正在上传', processing: '正在生成派生图', saved: '已导入',
  duplicate: '已存在', error: '失败', cancelled: '已取消',
};
const errors: Record<string, string> = {
  unsupported: '请选择可解码的 JPEG、PNG 或 WebP 图片。', extension: '文件扩展名与真实格式不符。',
  size: '单张图片不能超过 40 MiB。', pixels: '图片不能超过 6000 万像素。',
  decode: '图片无法完整解码或生成派生图。', timeout: '图片处理超时，可以重试。',
  busy: '已有两个导入任务在运行，请稍后重试。', storage: '私有素材库暂时无法写入。',
};

function upload(file: File, token: string, signal: AbortSignal, update: (value: Partial<Job>) => void): Promise<Status> {
  if (file.size > maxFileBytes) {
    update({ status: 'error', message: errors.size });
    return Promise.resolve('error');
  }
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const cancel = () => xhr.abort();
    const finish = (status: Status, message?: string) => {
      signal.removeEventListener('abort', cancel);
      update({ status, message });
      resolve(status);
    };
    xhr.open('POST', '/api/media/import');
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-Studio-Request', '1');
    xhr.setRequestHeader('X-Studio-Session', token);
    const extension = /\.([a-z0-9]{1,8})$/i.exec(file.name)?.[1].toLowerCase();
    if (extension) xhr.setRequestHeader('X-Studio-Media-Extension', extension);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total) update({ percent: Math.round(event.loaded * 100 / event.total) });
    };
    xhr.upload.onload = () => update({ status: 'processing', percent: undefined });
    xhr.onload = () => {
      let result: { duplicate?: boolean; code?: string } = {};
      try { result = JSON.parse(xhr.responseText) as typeof result; } catch { /* Show the generic service error. */ }
      if (xhr.status === 200) finish(result.duplicate ? 'duplicate' : 'saved');
      else finish('error', errors[result.code ?? ''] ?? '导入未确认，请检查 Studio 服务后重试。');
    };
    xhr.onerror = () => finish('error', '连接中断，可以重新导入。');
    xhr.onabort = () => finish('cancelled');
    if (signal.aborted) { finish('cancelled'); return; }
    signal.addEventListener('abort', cancel, { once: true });
    xhr.send(file);
  });
}

export function MediaPanel({ token, visible, onRecords, children }: {
  token: string; visible: boolean; onRecords: (records: MediaRecord[]) => void; children: ReactNode;
}) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [assets, setAssets] = useState<MediaRecord[]>([]);
  const [notice, setNotice] = useState('');
  const [listError, setListError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [running, setRunning] = useState(false);
  const chooser = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  const listing = useRef<AbortController | null>(null);

  const refresh = useCallback(async (apiToken: string) => {
    listing.current?.abort();
    const request = new AbortController();
    listing.current = request;
    try {
      const response = await fetch('/api/media', {
        headers: { 'x-studio-request': '1', 'x-studio-session': apiToken }, signal: request.signal,
      });
      if (!response.ok) throw new Error('Media listing failed');
      const result = await response.json() as MediaRecord[];
      if (!request.signal.aborted) { setAssets(result); onRecords(result); setListError(''); }
    } catch {
      if (!request.signal.aborted) setListError('无法读取私有素材库。可使用「刷新素材」。');
    }
  }, [onRecords]);
  useEffect(() => {
    if (!token) return;
    let mounted = true;
    void Promise.resolve().then(() => { if (mounted) return refresh(token); });
    return () => { mounted = false; };
  }, [token, visible, refresh]);
  useEffect(() => () => { active.current?.abort(); listing.current?.abort(); }, []);

  async function start(files: File[]) {
    if (!files.length || active.current || !token) return;
    if (files.length > maxBatchFiles) {
      setNotice('每批最多 20 张，请减少文件后重试。');
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    const queue: Job[] = files.map((file) => ({ file, id: crypto.randomUUID(), status: 'queued' }));
    setJobs(queue);
    setRunning(true);
    setNotice('');
    let next = 0;
    let complete = 0;
    let duplicates = 0;
    let failed = 0;
    const update = (id: string, fields: Partial<Job>) => setJobs((values) => values.map((job) => job.id === id ? { ...job, ...fields } : job));
    async function run() {
      while (!controller.signal.aborted && next < queue.length) {
        const job = queue[next++];
        update(job.id, { status: 'uploading', percent: 0 });
        const result = await upload(job.file, token, controller.signal, (value) => update(job.id, value));
        if (result === 'saved') complete++;
        if (result === 'duplicate') duplicates++;
        if (result === 'error') failed++;
      }
    }
    try {
      await Promise.all(Array.from({ length: Math.min(queue.length, maxConcurrentImports) }, run));
      setJobs((items) => items.map((job) => job.status === 'queued' ? { ...job, status: 'cancelled' } : job));
      setNotice((controller.signal.aborted ? '已取消未完成任务。' : '批次已完成。')
        + ' 新导入 ' + complete + '，重复 ' + duplicates + '，失败 ' + failed + '。');
      await refresh(token);
    } finally {
      active.current = null;
      setRunning(false);
    }
  }

  return <section hidden={!visible} aria-label="素材导入" className={styles.mediaPanel}>
    <div className={styles.mediaDrop} data-dragging={dragging}
      onDragOver={(event) => { event.preventDefault(); if (!running) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void start([...event.dataTransfer.files]);
      }}>
      <h2>导入图片</h2>
      <p>拖入 JPEG、PNG 或 WebP。每批最多 20 张，每张最多 40 MiB、6000 万像素。</p>
      <div className={styles.toolbar}>
        <input ref={chooser} type="file" hidden multiple accept=".jpg,.jpeg,.png,.webp" onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = '';
          void start(files);
        }} />
        <button type="button" className={styles.primary} disabled={running || !token} onClick={() => chooser.current?.click()}>选择图片</button>
        {running && <button type="button" onClick={() => active.current?.abort()}>取消本批</button>}
      </div>
    </div>
    {notice && <p role="status" className={styles.success}>{notice}</p>}
    {jobs.length > 0 && <ul className={styles.mediaList} aria-label="导入任务">
      {jobs.map((job) => <li key={job.id}>
        <strong>{job.file.name}</strong>
        <span>{statuses[job.status]}{job.message ? ' · ' + job.message : ''}</span>
        {job.percent !== undefined && job.status === 'uploading' &&
          <progress value={job.percent} max={100} aria-label={job.file.name + ' 上传进度'} />}
      </li>)}
    </ul>}
    <div className={styles.inlineHeader}>
      <h2>私有素材 <small>{assets.length}</small></h2>
      <button type="button" onClick={() => void refresh(token)}>刷新素材</button>
    </div>
    {listError && <p role="alert" className={styles.error}>{listError}</p>}
    {assets.length === 0 && !listError && <p className={styles.muted}>尚未导入图片。</p>}
    {assets.length > 0 && children}
  </section>;
}
