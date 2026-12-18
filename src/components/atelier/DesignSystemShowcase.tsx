import { useState } from 'react';
import {
  GALLERY_COLOR_SWATCHES,
  getAtelierArtworks,
  resolveArtworkSpatialLayout,
} from '../../data/artworks';
import { CURATOR_PROFILE } from '../../data/profile';
import type { ArtworkItem } from '../../types/gallery';
import { ArtworkFrame } from '../frame/ArtworkFrame';
import styles from './DesignSystemShowcase.module.css';

export interface DesignSystemShowcaseProps {
  isReducedMotion: boolean;
  showArchLines: boolean;
  onToggleArchLines: () => void;
  showMistLight: boolean;
  onToggleMistLight: () => void;
  atmosphereIntensity: 'subtle' | 'balanced' | 'luminous';
  onChangeIntensity: (level: 'subtle' | 'balanced' | 'luminous') => void;
}

export function DesignSystemShowcase({
  isReducedMotion,
  showArchLines,
  onToggleArchLines,
  showMistLight,
  onToggleMistLight,
  atmosphereIntensity,
  onChangeIntensity,
}: DesignSystemShowcaseProps) {
  const [simulateError, setSimulateError] = useState(false);
  const [selectedSample, setSelectedSample] = useState<ArtworkItem | null>(
    null
  );

  const [heroSample, ...frameSpecimens] = getAtelierArtworks().slice(0, 5);

  return (
    <main className={styles.atelierMain}>
      {/* ====================================================================
          ZONE 00: OVERVIEW & HERO MATERIALITY PREVIEW
          ==================================================================== */}
      <section id="overview" className={styles.overviewSection}>
        <div className={styles.overviewCopy}>
          <div className={styles.eyebrowRow}>
            <span className={styles.eyebrowCode}>DELIVERY BATCH A · STAGE 1.0 + 1.1</span>
            <span className={styles.eyebrowDivider} aria-hidden="true" />
            <span className={styles.eyebrowLabel}>
              Visual Design System & Materiality Atelier
            </span>
          </div>

          <h1 className={styles.heroDisplayTitle}>{CURATOR_PROFILE.siteTitle}</h1>
          <p className={styles.heroSubtitle}>{CURATOR_PROFILE.tagline}</p>
          <p className={styles.heroDescription}>
            {CURATOR_PROFILE.introLead} 本样板页用于在实际浏览器环境中检验{' '}
            <strong>奶油白艺术馆 + 雾蓝玻璃展厅 + 珍珠白未来艺术馆</strong>{' '}
            的色彩、中英文排版、晨光空间层次与三层立体画框微交互。
          </p>

          <div className={styles.manifestoPills}>
            <div className={styles.manifestoItem}>
              <span className={styles.manifestoKey}>Base Atmosphere</span>
              <strong className={styles.manifestoVal}>
                Cream White #F7F3EC · Mist Blue #DCE7F2
              </strong>
            </div>
            <div className={styles.manifestoItem}>
              <span className={styles.manifestoKey}>Frame Craftsmanship</span>
              <strong className={styles.manifestoVal}>
                Pearl Bevel + Ivory Passepartout + Specular Glaze
              </strong>
            </div>
            <div className={styles.manifestoItem}>
              <span className={styles.manifestoKey}>Asset Policy</span>
              <strong className={styles.manifestoVal}>
                Explicitly Marked SVG Placeholders (Zero CLS)
              </strong>
            </div>
          </div>
        </div>

        <div className={styles.overviewHeroFrame}>
          {heroSample ? (
            <ArtworkFrame
              artwork={heroSample}
              priority
              isReducedMotion={isReducedMotion}
              simulateImageError={simulateError}
              onSelect={(art) => setSelectedSample(art)}
            />
          ) : (
            <p role="status">No public artwork is available for this preview.</p>
          )}
        </div>
      </section>

      {/* ====================================================================
          ZONE 01: ARCHITECTURAL SPACE & MORNING LIGHT TESTBENCH
          ==================================================================== */}
      <section id="space-light" className={styles.zoneSection}>
        <div className={styles.zoneHeader}>
          <div>
            <span className={styles.zoneIndex}>01 / SPATIAL ATMOSPHERE</span>
            <h2 className={styles.zoneTitle}>
              Morning Light & Architectural Vault Space
            </h2>
          </div>
          <p className={styles.zoneSummary}>
            背景空间由奶油白建筑基底、雾蓝色天光漫射层与极简几何拱廊透视共同构成。您可通过下方开关实时检验各空间层的叠加效果。
          </p>
        </div>

        <div className={styles.spatialControlPanel}>
          <div className={styles.controlCard}>
            <span className={styles.controlLabel}>Mist Skylight Layer (雾蓝晨光层)</span>
            <p className={styles.controlDesc}>
              模拟穿过玻璃穹顶的柔和晨雾与天光漫射，营造轻盈通透感。
            </p>
            <button
              type="button"
              className={styles.controlToggleBtn}
              onClick={onToggleMistLight}
              aria-pressed={showMistLight}
            >
              {showMistLight ? 'Skylight: Visible' : 'Skylight: Hidden'}
            </button>
          </div>

          <div className={styles.controlCard}>
            <span className={styles.controlLabel}>
              Architectural Vault Lines (极简拱廊透视)
            </span>
            <p className={styles.controlDesc}>
              1px 渐变几何拱门与空间基准刻度线，强化艺术馆纵深秩序。
            </p>
            <button
              type="button"
              className={styles.controlToggleBtn}
              onClick={onToggleArchLines}
              aria-pressed={showArchLines}
            >
              {showArchLines ? 'Vault Lines: Visible' : 'Vault Lines: Hidden'}
            </button>
          </div>

          <div className={styles.controlCard}>
            <span className={styles.controlLabel}>
              Morning Light Intensity (环境光晕浓度)
            </span>
            <p className={styles.controlDesc}>
              调节雾蓝与珍珠白环境光的漫射强度，确保不喧宾夺主。
            </p>
            <div className={styles.segmentedGroup} role="group" aria-label="Atmosphere Intensity">
              {(['subtle', 'balanced', 'luminous'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`${styles.segmentBtn} ${
                    atmosphereIntensity === level ? styles.segmentBtnActive : ''
                  }`}
                  onClick={() => onChangeIntensity(level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          ZONE 02: CHROMATIC SYSTEM SWATCHES
          ==================================================================== */}
      <section id="palette" className={styles.zoneSection}>
        <div className={styles.zoneHeader}>
          <div>
            <span className={styles.zoneIndex}>02 / CHROMATIC SYSTEM</span>
            <h2 className={styles.zoneTitle}>
              Cream, Mist Blue & Pearl Gallery Palette
            </h2>
          </div>
          <p className={styles.zoneSummary}>
            摒弃深色科技风与紫蓝色 SaaS 模板色，以高明度暖白、清透雾蓝、柔和炭黑与微光金银构建统一视觉识别。
          </p>
        </div>

        <div className={styles.swatchGrid}>
          {GALLERY_COLOR_SWATCHES.map((swatch) => (
            <div key={swatch.token} className={styles.swatchCard}>
              <div
                className={styles.swatchColorPreview}
                style={{ backgroundColor: swatch.hex }}
              >
                <span
                  className={
                    swatch.textContrast === 'light'
                      ? styles.swatchHexOnDark
                      : styles.swatchHexOnLight
                  }
                >
                  {swatch.hex}
                </span>
                <span
                  className={
                    swatch.textContrast === 'light'
                      ? styles.swatchCatOnDark
                      : styles.swatchCatOnLight
                  }
                >
                  {swatch.category}
                </span>
              </div>
              <div className={styles.swatchMeta}>
                <strong className={styles.swatchName}>{swatch.name}</strong>
                <code className={styles.swatchToken}>{swatch.token}</code>
                <p className={styles.swatchRole}>{swatch.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ====================================================================
          ZONE 03: TYPOGRAPHY & EDITORIAL HIERARCHY
          ==================================================================== */}
      <section id="typography" className={styles.zoneSection}>
        <div className={styles.zoneHeader}>
          <div>
            <span className={styles.zoneIndex}>03 / TYPOGRAPHIC SCALE</span>
            <h2 className={styles.zoneTitle}>
              Editorial Serif & Modern Sans-Serif Pairing
            </h2>
          </div>
          <p className={styles.zoneSummary}>
            英文标题采用优雅高对比衬线体 <em>Cormorant Garamond</em>，中文与正文采用现代无衬线体{' '}
            <em>Plus Jakarta Sans / PingFang SC</em>，铭牌编号启用等宽数字对齐（<code>tabular-nums</code>）。
          </p>
        </div>

        <div className={styles.typeSpecimenBoard}>
          <div className={styles.typeRow}>
            <div className={styles.typeSpecMeta}>
              <span>Brand Wordmark</span>
              <code>0.78rem · Track 0.24em · Sans 600</code>
            </div>
            <div className={styles.typePreviewWordmark}>BETWEEN FRAMES</div>
          </div>

          <div className={styles.typeRow}>
            <div className={styles.typeSpecMeta}>
              <span>Hero Display Title</span>
              <code>clamp(3rem, 5.8vw, 5.5rem) · Serif 400</code>
            </div>
            <div className={styles.typePreviewHero}>
              Between Frames <em>— Light &amp; Memory</em>
            </div>
          </div>

          <div className={styles.typeRow}>
            <div className={styles.typeSpecMeta}>
              <span>Exhibition Wing Title</span>
              <code>clamp(2.1rem, 3.6vw, 3.4rem) · Serif 400</code>
            </div>
            <div className={styles.typePreviewSection}>
              Wing I · Imagined Realms · 幻境插画展厅
            </div>
          </div>

          <div className={styles.typeRow}>
            <div className={styles.typeSpecMeta}>
              <span>Curator Lead &amp; Body</span>
              <code>1.125rem / 0.975rem · Max 62ch · Sans 300/400</code>
            </div>
            <div className={styles.typePreviewBody}>
              <p className={styles.typeLeadSample}>
                An archive of imagination, light, and memory.
              </p>
              <p className={styles.typeParagraphSample}>
                网站本身即是一件前端创意作品。通过奶油白建筑空间、珍珠白画框卡纸与雾蓝色自然天光，让每一幅 NovelAI 插画与个人摄影在呼吸留白中呈现质感。
              </p>
            </div>
          </div>

          <div className={styles.typeRow}>
            <div className={styles.typeSpecMeta}>
              <span>Tombstone Caption</span>
              <code>0.8125rem · tabular-nums · Sans 400</code>
            </div>
            <div className={styles.typePreviewCaption}>
              <span>ARC · I-01</span>
              <span>{heroSample ? [heroSample.title, heroSample.subtitle].filter(Boolean).join(' · ') : 'Artwork title'}</span>
              <span>2026.03 · 900 × 1200 · NovelAI Diffusion</span>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          ZONE 04: PEARL FRAME MATERIALITY & HOVER INTERACTION SPECIMENS
          ==================================================================== */}
      <section id="frame-atelier" className={styles.zoneSection}>
        <div className={styles.zoneHeader}>
          <div>
            <span className={styles.zoneIndex}>04 / FRAME CRAFTSMANSHIP</span>
            <h2 className={styles.zoneTitle}>
              Pearl Frame Materiality & Hover Physics
            </h2>
          </div>
          <div className={styles.frameToolbar}>
            <p className={styles.zoneSummary}>
              将鼠标悬停于画框之上，检验轻微抬升、<code>±4.8°</code> 3D 倾角、玻璃微折射与灰蓝环境阴影变化。
            </p>
            <button
              type="button"
              className={`${styles.fallbackTestBtn} ${
                simulateError ? styles.fallbackTestBtnActive : ''
              }`}
              onClick={() => setSimulateError((prev) => !prev)}
              aria-pressed={simulateError}
            >
              {simulateError
                ? '✓ Showing Missing-Image Archive Fallback'
                : 'Simulate Missing Image Fallback (测试断链兜底)'}
            </button>
          </div>
        </div>

        {selectedSample && (
          <div className={styles.selectionToast} role="status">
            <span>
              已选中画框样板：<strong>{selectedSample.title}</strong> (
              {selectedSample.catalogNumber} · {selectedSample.aspectRatio}) — 完整 FLIP 全屏展开将在{' '}
              <em>交付 D (Artwork Viewer)</em> 中连接。
            </span>
            <button
              type="button"
              className={styles.toastCloseBtn}
              onClick={() => setSelectedSample(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        <div className={styles.specimenGrid}>
          {frameSpecimens.map((item, index) => (
            <div
              key={item.id}
              className={styles.specimenColumn}
              data-span={resolveArtworkSpatialLayout(item, index).colSpan}
            >
              <div className={styles.variantSpecHeader}>
                <span className={styles.variantTag}>
                  Variant: {item.frameVariant}
                </span>
                <span className={styles.variantRatio}>
                  Aspect {item.aspectRatio} ({item.image.width}×{item.image.height})
                </span>
              </div>
              <ArtworkFrame
                artwork={item}
                isReducedMotion={isReducedMotion}
                simulateImageError={simulateError}
                onSelect={(art) => setSelectedSample(art)}
              />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
