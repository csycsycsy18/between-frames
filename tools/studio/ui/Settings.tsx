import type { SiteCopy } from '../../../src/content/site-copy.ts';
import type { ArtworkItem } from '../../../src/types/gallery.ts';
import type { ArtworkDraft } from '../content/media-content.ts';
import styles from './Studio.module.css';

export interface Workspace {
  entranceCover?: ArtworkItem | null;
  legacyAi01?: ArtworkItem;
  root: string; branch: string; storageDirectory: string; publicSnapshot: string; publishedArtworkCount: number; artworkDrafts: ArtworkDraft[]; siteCopy: SiteCopy;
}
export type Backup = { status: 'available'; revision: string } | { status: 'missing' | 'invalid' | 'current' };

const backupText = {
  missing: '暂时没有可恢复的备份。保存草稿后会保留上一份有效修订。',
  invalid: '最近备份无法通过校验，当前草稿仍可继续使用。',
  current: '最近备份与当前读出的修订相同。',
};

export function Settings({ workspace, backup, backupError, busy, saving, visitorUrl, refresh, restore, openVisitor }: {
  workspace: Workspace; backup?: Backup; backupError: boolean; busy: boolean; saving: boolean; visitorUrl?: string;
  refresh: () => void; restore: (revision: string) => void; openVisitor: () => void;
}) {
  return <div className={styles.settingsGrid}>
    <section className={styles.settingsPanel} aria-labelledby="workspace-heading">
      <h2 id="workspace-heading">工作区</h2>
      <dl className={styles.settingsPaths}>
        <dt>分支</dt><dd>{workspace.branch || 'detached HEAD'}</dd>
        <dt>工作树</dt><dd>{workspace.root}</dd>
        <dt>草稿目录</dt><dd>{workspace.storageDirectory}</dd>
        <dt>公开快照</dt><dd>{workspace.publicSnapshot}</dd>
      </dl>
    </section>
    <section className={styles.settingsPanel} aria-labelledby="backup-heading">
      <h2 id="backup-heading">最近备份</h2>
      {backup?.status === 'available'
        ? <p>可恢复修订 <code>{backup.revision}</code>。恢复会生成新修订，并保留恢复前的草稿。</p>
        : <p>{backupError ? '暂时无法检查最近备份。' : backup ? backupText[backup.status] : '正在检查最近备份。'}</p>}
      <div className={styles.toolbar}>
        <button type="button" disabled={busy} onClick={refresh}>检查备份</button>
        {backup?.status === 'available' &&
          <button type="button" disabled={busy} onClick={() => restore(backup.revision)}>恢复最近备份</button>}
      </div>
    </section>
    <section className={styles.settingsPanel} aria-labelledby="visitor-heading">
      <h2 id="visitor-heading">访客站</h2>
      <p>从工作树的公开快照构建本地网站。项目和经历随公开候选更新。</p>
      <div className={styles.toolbar}>
        <button type="button" className={styles.primary} disabled={saving} onClick={openVisitor}>
          {saving ? '正在准备网站' : '打开当前网站'}
        </button>
        {visitorUrl && <a href={visitorUrl} target="_blank" rel="noopener noreferrer">在新标签页打开</a>}
      </div>
    </section>
  </div>;
}
