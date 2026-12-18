import type { PortfolioImage, PublicExperience, PublicProject } from '../../content/portfolio.ts';
import styles from './PortfolioSections.module.css';

function ProjectImage({ image }: { image: PortfolioImage }) {
  return <figure className={styles.image}>
    <img src={image.src} width={image.width} height={image.height} alt={image.alt} loading="lazy" decoding="async" />
  </figure>;
}

export function ProjectsSection({ projects }: { projects: PublicProject[] }) {
  return <section id="projects" className={styles.section} aria-labelledby="projects-title">
    <div className={styles.container}>
      <h2 id="projects-title" className={styles.title}>技术项目</h2>
      <div className={styles.projectList}>
        {projects.map((project) => (
          <article className={[
              project.featured ? styles.featured : styles.project,
              !project.cover && project.screenshots.length === 0 ? styles.textOnly : '',
            ].join(' ')} key={project.id} data-project-id={project.id}>
            <div className={styles.projectCopy}>
              {project.featured && <span className={styles.featuredLabel}>精选项目</span>}
              <h3>{project.title}</h3>
              {project.summary && <p className={styles.summary}>{project.summary}</p>}
              {project.details && <p className={styles.details}>{project.details}</p>}
              {(project.role || project.stack) && <dl className={styles.meta}>
                {project.role && <div><dt>角色</dt><dd>{project.role}</dd></div>}
                {project.stack && <div><dt>技术栈</dt><dd>{project.stack}</dd></div>}
              </dl>}
            </div>
            {(project.cover || project.screenshots.length > 0) && (
              <div className={styles.projectMedia}>
                {project.cover && <ProjectImage image={project.cover} />}
                {project.screenshots.length > 0 && <div role="group" aria-label="项目截图" className={styles.screenshots}>
                  {project.screenshots.map((image, index) => <ProjectImage image={image} key={image.src + ':' + index} />)}
                </div>}
              </div>
            )}
            {project.repository && <a className={styles.repository} href={project.repository}
              target="_blank" rel="noopener noreferrer" aria-label={project.title + ' · 查看仓库（新标签页）'}>
              查看仓库 <span aria-hidden="true">↗</span>
            </a>}
          </article>
        ))}
      </div>
    </div>
  </section>;
}

const categories = {
  education: '教育', competition: '竞赛', certification: '认证', internship: '实习',
  'open-source': '开源', milestone: '里程碑', other: '其他',
};

function TimelineDate({ started, ended }: Pick<PublicExperience, 'started' | 'ended'>) {
  return <span className={styles.date}>
    {started && <time dateTime={started}>{started.replace('-', '.')}</time>}
    {ended && started !== ended && <>
      {started ? ' — ' : '截至 '}
      <time dateTime={ended}>{ended.replace('-', '.')}</time>
    </>}
  </span>;
}

export function ExperienceSection({ experiences }: { experiences: PublicExperience[] }) {
  return <section id="experience" className={styles.section} aria-labelledby="experience-title">
    <div className={styles.container}>
      <h2 id="experience-title" className={styles.title}>经历与荣誉</h2>
      <ol className={styles.timeline}>
        {experiences.map((entry) => <li key={entry.id} data-experience-id={entry.id}>
          <TimelineDate started={entry.started} ended={entry.ended} />
          <div className={styles.experienceCopy}>
            <span className={styles.category}>{categories[entry.category]}</span>
            <h3>{entry.title}</h3>
            {(entry.organization || entry.role) &&
              <p className={styles.experienceMeta}>{[entry.organization, entry.role].filter(Boolean).join(' · ')}</p>}
            {entry.summary && <p className={styles.summary}>{entry.summary}</p>}
            {entry.details && <p className={styles.details}>{entry.details}</p>}
          </div>
        </li>)}
      </ol>
    </div>
  </section>;
}
