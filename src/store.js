import { create } from 'zustand';

export const useMuseum = create((set) => ({
  phase: 'welcome', // welcome | loading | museum
  photos: [],
  overlay: null, // { type: 'photo', index } | { type: 'letter' }
  focus: null, // { id, type, title }
  helpOpen: false,
  muted: false,
  volume: 0.55,
  firstHint: false,
  toast: null,
  progress: 0,
  flat: false,
  wish: 0,

  enter: () => set({ phase: 'loading' }),
  ready: () => set({ phase: 'museum', firstHint: true }),
  setProgress: (progress) => set({ progress }),
  setFlat: (flat) => set({ flat }),
  setPhotos: (photos) => set({ photos }),
  setOverlay: (overlay) => set({ overlay }),
  closeOverlay: () => set({ overlay: null }),
  setFocus: (focus) => set((state) => {
    if (state.focus?.id === focus?.id && state.focus?.type === focus?.type) return state;
    return { focus };
  }),
  openPhoto: (index) => set({ overlay: { type: 'photo', index } }),
  openLetter: () => set({ overlay: { type: 'letter' } }),
  celebrate: () =>
    set((state) => ({
      wish: state.wish + 1,
      toast: state.wish === 0 ? 'Make a wish, Jari ❤️' : 'Your wish is on its way ❤️'
    })),
  setHelp: (helpOpen) => set({ helpOpen }),
  dismissHint: () => set({ firstHint: false }),
  setMuted: (muted) => set({ muted }),
  setVolume: (volume) => set({ volume }),
  showToast: (toast) => set({ toast })
}));
