import type { ReactNode } from 'react';
import { galleryZones, type SiteCopy } from '../../../src/content/site-copy.ts';
import styles from './Studio.module.css';

const sections = {
  seo: '搜索摘要', header: '页眉', nav: '顶部导航', footerNav: '页脚导航', footer: '页脚',
  entrance: '首页', atrium: '门厅与展翼入口', ai: 'AI 插画展翼', photography: '摄影展翼', about: '关于策展与创作',
} satisfies Record<Exclude<keyof SiteCopy, 'visible'>, string>;
const zones = { entrance: '首页', atrium: '门厅', 'ai-art': 'AI 插画', photography: '摄影', about: 'About' } as const;
const common: Record<string, string> = {
  title: '标题', description: '搜索描述', wordmark: '字标', label: '展览说明', subtitle: '副标题',
  returnTop: '返回首页按钮', materials: '材质说明', eyebrow: '展区眉题', titleFirst: '标题第一行', titleSecond: '标题第二行',
  titleChinese: '中文标题', lead: '短标语', intro: '介绍段落', enter: '进入展厅按钮', ai: '插画快捷入口', photo: '摄影快捷入口',
  scroll: '向下浏览按钮', scrollNote: '向下浏览说明', aiSubtitle: '插画入口副标题', aiTitle: '插画标题', aiIntro: '插画介绍',
  aiEnter: '进入插画区按钮', photoSubtitle: '摄影入口副标题', photoTitle: '摄影标题', photoIntro: '摄影介绍',
  photoEnter: '进入摄影区按钮', tag: '展区标签', nextTitle: '下一展区提示标题', nextIntro: '下一展区介绍', next: '下一展区按钮',
  interests: '兴趣列表标题', craft: '技术陈列标题', craftHint: '技术陈列短说明', labEyebrow: '创意实验室眉题', labTitle: '创意实验室标题',
  labIntro: '创意实验室介绍', aiJump: '跳转插画按钮', photoJump: '跳转摄影按钮', atelier: '打开样板间按钮',
};
const prose = /(?:description|intro)$/i;

export function PageCopyEditor({ site, change, children }: { site: SiteCopy; change: (site: SiteCopy) => void; children: ReactNode }) {
  return <div className={styles.copyEditor}>
    <section aria-labelledby="visible-sections">
      <h2 id="visible-sections">展区显示</h2>
      <p className={styles.muted}>首页始终可用。隐藏展区会同步移除对应的导航与入口。展区顺序跟随现有展馆布局。</p>
      <div className={styles.options}>
        {galleryZones.filter((id) => id !== 'entrance').map((id) => <label key={id}>
          <input type="checkbox" checked={site.visible[id]} onChange={(event) =>
            change({ ...site, visible: { ...site.visible, [id]: event.target.checked } })} /> 显示{zones[id]}
        </label>)}
      </div>
    </section>
    {(Object.keys(sections) as (keyof typeof sections)[]).map((section) => <details className={styles.archiveFields} key={section} open={section === 'entrance'}>
      <summary>{sections[section]}</summary>
      {section === 'entrance' && children}
      <div className={styles.formGrid}>
        {Object.entries(site[section]).map(([key, value]) => {
          const label = section === 'nav' || section === 'footerNav' ? zones[key as keyof typeof zones]
            : section === 'seo' && key === 'title' ? '浏览器标题' : common[key] ?? key;
          const update = (text: string) => change({ ...site, [section]: { ...site[section], [key]: text } });
          return <label className={prose.test(key) ? styles.wideField : styles.field} key={key}>
            <span>{label}</span>
            {prose.test(key) ? <textarea rows={3} maxLength={1200} value={value} onChange={(event) => update(event.target.value)} />
              : <input maxLength={1200} value={value} onChange={(event) => update(event.target.value)} />}
          </label>;
        })}
      </div>
    </details>)}
  </div>;
}
