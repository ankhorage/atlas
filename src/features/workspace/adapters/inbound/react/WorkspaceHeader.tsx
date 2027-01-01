'use client';
import { AppHeader } from '@ankhorage/zora/web/app-header';
import { Breadcrumbs } from '@ankhorage/zora/web/breadcrumbs';
import { Heading } from '@ankhorage/zora/web/heading';
import { Image } from '@ankhorage/zora/web/image';
import { ThemeModeToggle } from '@ankhorage/zora/web/theme-mode-toggle';

import { createWorkspaceBreadcrumbItems } from '@/features/workspace/application/use-cases/createWorkspaceBreadcrumbItems';
import { resolveBreadcrumbNavigationPath } from '@/features/workspace/application/use-cases/resolveBreadcrumbNavigationPath';
import type { ProjectTreeNode } from '@/types/projectTree';

import styles from './WorkspaceHeader.module.css';

const ATLAS_BRAND_ICON =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAACVklEQVR4nG2TTYiNURjHf895z/veufcyvilkgzJkMUjCRNIMJWUMyiRpViYmCwtLaw1SFpaifKaIsmEzpYgUWQgp8pUYd77unfu+7zmPxTtzXZff7jzn/3z0f84Rtp3LBSPJGQnCA/i0CGqYIAgMAqTO8wfxiK0o7oZrckdtMBqflmhKL8kYjVSHxwElKOaQWlQNmhQlLB6ylbGc2A39CSIGVCDTiYDGjhM96ynkQk5eGMAHprG+R4wxCHZi7FoTBRzQ17WK4/vXgDX4ekGGQb3+U9aI4GPH/DlTKY1W+TZYZtG8ZjROESONcvmngJisQO+eVh48/cCdgXcc7mwF36icHKOOwAjVoQodm5dSjR33H7/n0ctPfP4xSlfHcuJShaDBi79OIkLUFNLd3sKpy0842rWK4/vXcvbaM3a2LWbK9Dx4/cuLPzs3wvjnErvaW3jz8ReHdqxkycIZzJ6W59i+1bx4+51921dQ/VLC1Hlhs87gU8+B7rWcOLiOcjXh5oPXbOm9ilfo3LSUzvYWZjXnCYCL917VViJhW786rxRCS+lhH4Ex3Hr4mq8/yzRPzYHA8EiVudPy7N66jMAIc7ed58dwBWsDrCoExlCuxGw5cp048Tx+/hFbjHBpZn1gDelYTOuVBcxsbmJwqIINDaqK2I39ms0CaTkBgagQ4evMUsAYIa4k4Dy2GGVBUIviEBFUTa4YoYD3WkucxHslyocI4LL77CkrXCIsGFB1XmvJ/8N7nUhWJSwYvLttnR3ps4lEmHAv3gX13/n/iEesJxm/m0ra8xvdevOqWP1lxwAAAABJRU5ErkJggg==';

/*** Renders workspace breadcrumbs, the snapshot marker, and the theme action. */
export function WorkspaceHeader(props: WorkspaceHeaderProps) {
  return (
    <AppHeader inverted safeAreaTop={false} testID="workspace-header">
      <div className={styles.content}>
        <WorkspaceIdentity {...props} />
        <div className={styles.actions} data-testid="workspace-header-actions">
          <WorkspaceHeaderActions {...props} />
        </div>
      </div>
    </AppHeader>
  );
}

/*** Renders the fixed Atlas brand and navigable package context in the compact header. */
function WorkspaceIdentity(props: WorkspaceHeaderProps) {
  return (
    <div className={styles.identity}>
      <Image alt="Atlas" height={24} source={ATLAS_BRAND_ICON} width={24} />
      <Heading level={3} numberOfLines={1} size="h5">
        Atlas
      </Heading>
      <div className={styles.breadcrumbs}>
        <Breadcrumbs
          compact
          items={createWorkspaceBreadcrumbItems(
            props.currentPackage,
            props.projectName,
            props.projectTree
          )}
          separator="›"
          testID="workspace-breadcrumbs"
          onItemPress={({ id }: { readonly id: string }) =>
            props.onNavigate(resolveBreadcrumbNavigationPath(id))
          }
        />
      </div>
    </div>
  );
}

/*** Marks the portable snapshot and renders the theme action without expanding the header row. */
function WorkspaceHeaderActions(props: WorkspaceHeaderProps) {
  return (
    <>
      {props.offline ? <span aria-label="Offline snapshot">Offline snapshot</span> : null}
      <ThemeModeToggle size="m" />
    </>
  );
}

interface WorkspaceHeaderProps {
  readonly currentPackage: string;
  readonly projectName: string;
  readonly projectTree: readonly ProjectTreeNode[];
  readonly offline?: boolean;
  readonly onNavigate: (path: string) => void;
}
