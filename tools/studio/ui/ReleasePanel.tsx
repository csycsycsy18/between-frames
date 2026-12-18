import { useState } from 'react';
import type { CandidateReport, CheckReport } from '../release/service.ts';
import { coverPromptNotice } from './editor-model.ts';
import styles from './Studio.module.css';

type Cover = Parameters<typeof coverPromptNotice>[0];

export function ReleasePanel({ token, revision, unsaved, savedCover, onApplied }: {
  token: string; revision: string; unsaved: boolean; savedCover?: Cover; onApplied: () => Promise<void>;
}) {
  const [candidate, setCandidate] = useState<CandidateReport>();
  const permission = coverPromptNotice({ aiMeta: { publicPromptVisible: candidate?.coverPromptVisible } });
  const [checks, setChecks] = useState<CheckReport>();
  const [publicUrl, setPublicUrl] = useState<string>();
  const [preview, setPreview] = useState<{ url: string; revision: string }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean }>();
  const headers = { 'x-studio-request': '1', 'x-studio-session': token };

  async function request<T>(action: string, body?: unknown): Promise<T> {
    const response = await fetch('/api/release/' + action, body === undefined ? { headers } : {
      method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    if (!response.ok) {
      const result = await response.json() as { error?: string };
      throw new Error(result.error || '请求失败。');
    }
    return await response.json() as T;
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage(undefined);
    try {
      await action();
    } catch (error) {
      setMessage({ error: true, text: error instanceof Error ? error.message : '操作失败。' });
    } finally {
      setBusy(false);
    }
  }

  function accept(next: CandidateReport) {
    setCandidate(next);
    setChecks(undefined);
  }

  function openPreview() {
    const tab = window.open();
    if (tab) tab.opener = null;
    void run(async () => {
      try {
        const result = await request<NonNullable<typeof preview>>('preview', { revision });
        if (tab && !tab.closed) {
          tab.location.replace(result.url);
          setPreview(undefined);
        } else {
          setPreview(result);
        }
        setMessage({ error: false, text: '私有预览已构建。草稿修订 ' + result.revision });
      } catch (error) {
        tab?.close();
        throw error;
      }
    });
  }

  return <section className={styles.release} aria-label="预览与发布检查">
    <section>
      <h2>私有预览</h2>
      <p>从已保存的草稿构建真实访客页面。当前修订 <code>{revision}</code></p>
      {unsaved && <p>保存草稿后可预览和生成候选。</p>}
      <button type="button" disabled={busy || unsaved} onClick={openPreview}>打开私有预览</button>
      {preview && <p><a href={preview.url} target="_blank" rel="noopener noreferrer">打开已构建的私有预览</a></p>}
      <button type="button" disabled={busy} onClick={() => {
        const tab = window.open();
        if (tab) tab.opener = null;
        void run(async () => {
          try {
            const result = await request<{ url: string }>('public', {});
            if (tab && !tab.closed) tab.location.replace(result.url);
            else setPublicUrl(result.url);
          } catch (error) {
            tab?.close();
            throw error;
          }
        });
      }}>对照当前公开版</button>
      {publicUrl && <p><a href={publicUrl} target="_blank" rel="noopener noreferrer">打开当前公开版</a></p>}
    </section>
    <section>
      <h2>公开候选</h2>
      <p>已保存草稿 · {coverPromptNotice(savedCover)}</p>
      <div className={styles.toolbar}>
        <button type="button" disabled={busy || unsaved} onClick={() => void run(async () =>
          accept(await request<CandidateReport>('prepare', { revision })))}>生成公开候选</button>
        <label>导入候选 JSON <input type="file" accept=".json,application/json" disabled={busy} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void run(async () => {
            if (file.size > 64 * 1024 * 1024) throw new Error('公开候选文件超过 64 MiB。');
            accept(await request<CandidateReport>('import', await file.text()));
          });
        }} /></label>
      </div>
      {candidate && <>
        <dl className={styles.releaseTarget}>
          <dt>目标工作树</dt><dd>{candidate.base.root}</dd>
          <dt>分支和 HEAD</dt><dd>{candidate.base.branch} · {candidate.base.head}</dd>
          <dt>候选摘要</dt><dd>{candidate.id}</dd>
          <dt>派生图体积</dt><dd>{(candidate.mediaBytes / 1024).toFixed(1)} KiB</dd>
        </dl>
        <p>本次候选 · {permission}</p>
        <h3>公开差异</h3>
        {candidate.changes.length ? <ul>{candidate.changes.map((change) =>
          <li key={change.path}><details>
            <summary>{change.path} · {change.kind === 'added' ? '新增' : change.kind === 'removed' ? '撤下' : '更新'}</summary>
            <div className={styles.compare}>
              <div><h4>当前</h4><pre>{change.before === undefined ? '无' : JSON.stringify(change.before, null, 2)}</pre></div>
              <div><h4>候选</h4><pre>{change.after === undefined ? '无' : JSON.stringify(change.after, null, 2)}</pre></div>
            </div>
          </details></li>)}</ul> : <p>公开内容和受管文件没有差异。</p>}
        <div className={styles.toolbar}>
          <button type="button" disabled={busy} onClick={() => void run(async () => {
            setChecks(undefined);
            setChecks(await request<CheckReport>('check', { id: candidate.id }));
          })}>运行发布前检查</button>
          <a href="#" onClick={(event) => {
            event.preventDefault();
            void run(async () => {
              const response = await fetch('/api/release/export?id=' + candidate.id, { headers });
              if (!response.ok) throw new Error('候选已变更，请重新生成或导入。');
              const url = URL.createObjectURL(await response.blob());
              const link = document.createElement('a');
              link.href = url;
              link.download = 'between-frames-candidate.json';
              link.click();
              window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            });
          }}>导出候选 JSON</a>
        </div>
        {checks && <ul aria-label="发布前检查结果">{checks.steps.map(({ name, code, output }) =>
          <li key={name}><details><summary>{name} · {code === null ? '未运行' : '退出码 ' + code}</summary><pre>{output}</pre></details></li>
        )}</ul>}
        <button type="button" className={styles.primary} disabled={busy || unsaved || !checks?.passed || candidate.changes.length === 0}
          onClick={() => {
            if (!window.confirm('将审查过的公开候选应用到本地工作树？差异中撤下的受管派生图将同时移除。\n' + permission)) return;
            void run(async () => {
              await request('apply', { id: candidate.id });
              setCandidate(undefined);
              setChecks(undefined);
              try {
                await onApplied();
                setMessage({ error: false, text: '公开候选已应用，工作区信息已刷新。' });
              } catch {
                setMessage({ error: true, text: '公开候选已应用，工作区信息刷新失败。请使用「读取最新」重试。' });
              }
            });
          }}>确认应用到工作树</button>
      </>}
      <p>外部链接可达性未检查。</p>
    </section>
    {busy && <p role="status">正在处理预览或候选。</p>}
    {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? styles.error : styles.success}>{message.text}</p>}
  </section>;
}
