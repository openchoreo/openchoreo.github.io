import React, { type ReactNode } from 'react';
import DocVersionBanner from '@theme-original/DocVersionBanner';
import type DocVersionBannerType from '@theme/DocVersionBanner';
import type { WrapperProps } from '@docusaurus/types';
import { useDocsVersion } from '@docusaurus/plugin-content-docs/client';

type Props = WrapperProps<typeof DocVersionBannerType>;

const RENAME_NOTE_VERSIONS = ['v1.3.x', 'v1.2.x', 'v1.1.x', 'v1.0.x'];

export default function DocVersionBannerWrapper(props: Props): ReactNode {
  const { version } = useDocsVersion();
  return (
    <>
      {RENAME_NOTE_VERSIONS.includes(version) && (
        <div className="alert alert--warning margin-bottom--md" role="alert">
          OpenChoreo will be OpenRiti from v1.4.0.
        </div>
      )}
      <DocVersionBanner {...props} />
    </>
  );
}
