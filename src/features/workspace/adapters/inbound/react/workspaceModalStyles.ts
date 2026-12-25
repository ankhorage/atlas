export const modalOverlayStyle = {
  alignItems: 'center',
  flex: 1,
  justifyContent: 'center',
  padding: 16,
} as const;

export const modalBackdropStyle = {
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  bottom: 0,
  left: 0,
  position: 'absolute' as const,
  right: 0,
  top: 0,
} as const;

export const modalSurfaceStyle = {
  maxHeight: '100%',
  maxWidth: 960,
  padding: 24,
  width: '100%',
} as const;
