import { siteCopy } from '../../content/visitor-site.ts';
import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { CuratorProfile } from '../../types/gallery';
import styles from './AboutSpace.module.css';

export interface AboutSpaceProps {
  profile: CuratorProfile;
  totalArtworksCount: number;
  aiArtworksCount: number;
  photoArtworksCount: number;
  isReducedMotion: boolean;
  onNavigateZone: (zoneId: string) => void;
  onOpenAtelier?: () => void;
}

export function AboutSpace({
  profile,
  totalArtworksCount,
  aiArtworksCount,
  photoArtworksCount,
  isReducedMotion,
  onNavigateZone,
  onOpenAtelier,
}: AboutSpaceProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (isReducedMotion) {
        return;
      }

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const revealNodes = sectionRef.current?.querySelectorAll(
          '[data-about-reveal]'
        );
        if (!revealNodes || revealNodes.length === 0) {
          return;
        }

        gsap.fromTo(
          revealNodes,
          {
            y: 28,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.78,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 78%',
              once: true,
            },
          }
        );
      });

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [isReducedMotion] }
  );

  return (
    <section
      id="about"
      ref={sectionRef}
      className={styles.aboutSection}
      aria-labelledby="about-pavilion-title"
    >
      <div className={styles.aboutContainer}>
        {/* 1. Asymmetric Curatorial Grid: Essay & Dual Practice (Left) + Pearl Dossier Card (Right) */}
        <div className={styles.pavilionGrid}>
          <div className={styles.essayColumn} data-about-reveal>
            <div className={styles.eyebrowRow}>
              <span className={styles.roomIndexBadge}>{siteCopy.about.eyebrow}</span>
              <span className={styles.roomSubtleTag}>{siteCopy.about.tag}</span>
            </div>

            <h2 id="about-pavilion-title" className={styles.pavilionTitle}>{siteCopy.about.title}<span className={styles.pavilionTitleSub}>{profile.tagline}</span>
            </h2>

            <blockquote className={styles.philosophyQuote}>
              “{profile.philosophy}”
            </blockquote>

            <p className={styles.curatorialEssay}>
              {profile.dualPracticeEssay ?? profile.introLead}
            </p>

            {/* Dialogue between NovelAI Illustration & Optical Photography */}
            <div className={styles.dualMediumRow}>
              <article
                className={`${styles.mediumDialogueCard} ${styles.mediumCardAi}`}
              >
                <span className={styles.mediumCardEyebrow}>
                  PRACTICE I · NOVELAI ILLUSTRATION
                </span>
                <h3 className={styles.mediumCardHeading}>{siteCopy.about.aiTitle}</h3>
                <p className={styles.mediumCardBody}>{siteCopy.about.aiIntro}</p>
              </article>

              <article
                className={`${styles.mediumDialogueCard} ${styles.mediumCardPhoto}`}
              >
                <span className={styles.mediumCardEyebrow}>
                  PRACTICE II · OPTICAL PHOTOGRAPHY
                </span>
                <h3 className={styles.mediumCardHeading}>{siteCopy.about.photoTitle}</h3>
                <p className={styles.mediumCardBody}>{siteCopy.about.photoIntro}</p>
              </article>
            </div>
          </div>

          {/* 2. Right Column: Tactile Pearl White Curator Dossier Card */}
          <aside
            className={styles.dossierColumn}
            aria-label="Curator Profile Dossier"
            data-about-reveal
          >
            <div className={styles.curatorDossierFrame}>
              <div className={styles.curatorDossierInner}>
                <div className={styles.dossierHeaderBlock}>
                  <span className={styles.dossierCode}>
                    CURATORIAL DOSSIER · EDITION v1.0
                  </span>
                  <h3 className={styles.curatorName}>{profile.curatorName}</h3>
                  <p className={styles.curatorRole}>{profile.curatorRole}</p>
                </div>

                {/* Live Exhibition Collection Ledger */}
                <div
                  className={styles.archiveStatsRow}
                  aria-label="Live Exhibition Plate Counts"
                >
                  <div className={styles.statItem}>
                    <span className={styles.statValue}>
                      {String(totalArtworksCount).padStart(2, '0')}
                    </span>
                    <span className={styles.statLabel}>Total Plates</span>
                  </div>
                  <div className={styles.statItem}>
                    <span className={styles.statValue}>
                      {String(aiArtworksCount).padStart(2, '0')}
                    </span>
                    <span className={styles.statLabel}>Wing I · AI Art</span>
                  </div>
                  <div className={styles.statItem}>
                    <span className={styles.statValue}>
                      {String(photoArtworksCount).padStart(2, '0')}
                    </span>
                    <span className={styles.statLabel}>Wing II · Photo</span>
                  </div>
                </div>

                {/* Creative Interests */}
                <div className={styles.interestsBlock}>
                  <span className={styles.blockHeading}>{siteCopy.about.interests}</span>
                  <ul className={styles.interestList}>
                    {profile.interests.map((interest) => (
                      <li key={interest} className={styles.interestItem}>
                        <span
                          className={styles.interestDot}
                          aria-hidden="true"
                        />
                        <span>{interest}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Editable Links & Channels */}
                <div className={styles.linksBlock}>
                  <span className={styles.blockHeading}>
                    Archive Channels &amp; Editable Links
                  </span>
                  {profile.links.map((link) => {
                    if (link.isPlaceholder || !link.href) {
                      return (
                        <div
                          key={link.label}
                          className={`${styles.linkCard} ${styles.linkCardStatic}`}
                        >
                          <div className={styles.linkTopRow}>
                            <span className={styles.linkLabelMuted}>
                              {link.label}
                            </span>
                            <span className={styles.linkPlaceholderTag}>
                              Editable Slot
                            </span>
                          </div>
                          {link.note && (
                            <span className={styles.linkNote}>{link.note}</span>
                          )}
                        </div>
                      );
                    }

                    const isExternal = link.href.startsWith('http');
                    return (
                      <a
                        key={link.label}
                        href={link.href}
                        className={styles.linkCard}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                      >
                        <div className={styles.linkTopRow}>
                          <span className={styles.linkLabel}>
                            {link.label} {isExternal ? '↗' : ''}
                          </span>
                        </div>
                        {link.note && (
                          <span className={styles.linkNote}>{link.note}</span>
                        )}
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* 3. Architectural & Creative Craft Matrix */}
        <div className={styles.craftMatrixBlock} data-about-reveal>
          <div className={styles.craftHeaderRow}>
            <h3 className={styles.craftSectionTitle}>{siteCopy.about.craft}</h3>
            <span className={styles.craftSectionHint}>{siteCopy.about.craftHint}</span>
          </div>

          <div className={styles.craftCardsGrid}>
            {profile.techStack.map((group) => (
              <div key={group.category} className={styles.craftCard}>
                <h4 className={styles.craftCategoryTitle}>{group.category}</h4>
                <div className={styles.craftChipList}>
                  {group.items.map((item) => (
                    <span key={item} className={styles.craftChip}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Phase 2 Spatial Roadmap Banner (Room 06 · Creative Lab) */}
        <div className={styles.creativeLabBanner} data-about-reveal>
          <div className={styles.labCopyGroup}>
            <span className={styles.labEyebrow}>{siteCopy.about.labEyebrow}</span>
            <h3 className={styles.labTitle}>{siteCopy.about.labTitle}</h3>
            <p className={styles.labDesc}>{siteCopy.about.labIntro}</p>
          </div>

          <div className={styles.labActions}>
            {siteCopy.visible['ai-art'] && (
              <button
                type="button"
                className={styles.labBtn}
                onClick={() => onNavigateZone('ai-art')}
              >{siteCopy.about.aiJump}</button>
            )}
            {siteCopy.visible.photography && (
              <button
                type="button"
                className={styles.labBtn}
                onClick={() => onNavigateZone('photography')}
              >{siteCopy.about.photoJump}</button>
            )}
            {onOpenAtelier && (
              <button
                type="button"
                className={styles.labBtn}
                onClick={onOpenAtelier}
              >{siteCopy.about.atelier}</button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
