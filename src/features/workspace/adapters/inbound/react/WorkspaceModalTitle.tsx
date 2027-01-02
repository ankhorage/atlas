import { IconButton } from '@ankhorage/zora/web/icon-button';
import { Text } from '@ankhorage/zora/web/text';

import styles from './WorkspaceHeader.module.css';

/*** Renders a modal title with an explicit, accessible ZORA close action. */
export function WorkspaceModalTitle({ label, onDismiss, title }: WorkspaceModalTitleProps) {
  return (
    <span className={styles.modalTitle}>
      <Text variant="label" weight="bold">
        {title}
      </Text>
      <IconButton
        icon={{ name: 'close-outline' }}
        label={label}
        size="m"
        variant="ghost"
        onPress={onDismiss}
      />
    </span>
  );
}

interface WorkspaceModalTitleProps {
  readonly label: string;
  readonly title: string;
  readonly onDismiss: () => void;
}
