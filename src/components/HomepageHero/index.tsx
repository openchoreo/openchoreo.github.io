import type { ReactNode } from "react";
import React from "react";
import useBaseUrl from "@docusaurus/useBaseUrl";
import ThemedImage from "@theme/ThemedImage";
import Button from "@site/src/components/common/Button";
import styles from "./styles.module.css";

/**
 * Homepage Hero Component
 * This is the hero section at the top of the homepage
 */
export default function HomepageHero(): ReactNode {
  return (
    <section className={styles.hero} data-section-bg="white">
      <div className={`container ${styles.heroContent}`}>
        <ThemedImage
          alt="OpenRiti Logo"
          className={styles.heroLogo}
          sources={{
            light: useBaseUrl("/img/openriti-icon-ink.svg"),
            dark: useBaseUrl("/img/openriti-icon-white.svg"),
          }}
        />

        <h1 className={styles.heroTagline}>
          Build your internal developer platform with OpenRiti
        </h1>
        <p className={styles.heroSubtitle}>
          Go from zero to platform, or take what you have further.
          <br />
          One IDP for humans and agents.
        </p>

        <p className={styles.heroMeta}>
          <span>Formerly OpenChoreo</span>
          <span aria-hidden="true">·</span>
          <a
            className={styles.heroCncf}
            href="https://www.cncf.io/projects/openchoreo/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>A CNCF Sandbox Project</span>
          </a>
        </p>

        {/* Call-to-action buttons */}
        <div className={styles.heroButtons}>
          <Button
            className={styles.heroButton}
            to="https://demo.openchoreo.wso2.com/"
          >
            Explore Playground
          </Button>
          <Button
            className={styles.heroButton}
            to="/docs/"
          >
            Documentation
          </Button>
        </div>
      </div>
    </section>
  );
}
