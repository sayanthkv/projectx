import { useEffect, useId, useRef } from 'react';

const VALID_TABS = new Set(['home', 'transactions', 'savings', 'goals', 'profile']);

let currentSeq = 0;
let currentTab = 'home';
let initialized = false;
let suppressPopCount = 0;
let tabChangeCallback = null;

// Stack of open modals/sheets in chronological open order:
// Array<{ id: string, seq: number, onClose: () => void }>
const modalStack = [];
const mountedModalIds = new Set();
const poppedByHardwareIds = new Set();
const pendingCleanupTimers = new Map();

function ensureListener() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const existing = window.history.state;
  const restoredTab = VALID_TABS.has(existing?.tab) ? existing.tab : 'home';
  currentTab = restoredTab;

  if (existing && typeof existing.pwSeq === 'number') {
    currentSeq = existing.pwSeq;
    if (existing.modalId) {
      // Clear stale modalId left over across a page reload
      window.history.replaceState({ pwSeq: currentSeq, tab: restoredTab }, '');
    }
  } else {
    currentSeq = 0;
    window.history.replaceState({ pwSeq: 0, tab: restoredTab }, '');
  }

  window.addEventListener('popstate', handlePopState);
}

function handlePopState(event) {
  const nextState = event.state;
  const nextSeq = typeof nextState?.pwSeq === 'number' ? nextState.pwSeq : 0;

  if (suppressPopCount > 0) {
    suppressPopCount -= 1;
    currentSeq = nextSeq;
    return;
  }

  currentSeq = nextSeq;

  // Close top-most open modal first instead of leaving page or quitting app
  if (modalStack.length > 0) {
    const topModal = modalStack[modalStack.length - 1];
    if (topModal.seq > nextSeq) {
      modalStack.pop();
      poppedByHardwareIds.add(topModal.id);
      topModal.onClose();
      return;
    }
  }

  // Otherwise restore the previous tab/page stored in browser history
  const targetTab = VALID_TABS.has(nextState?.tab) ? nextState.tab : 'home';
  currentTab = targetTab;
  if (typeof tabChangeCallback === 'function') {
    tabChangeCallback(targetTab);
  }
}

export function initBackNavigation(onTabRestore) {
  tabChangeCallback = onTabRestore;
  ensureListener();
  return () => {
    if (tabChangeCallback === onTabRestore) {
      tabChangeCallback = null;
    }
  };
}

export function getInitialTab() {
  if (typeof window === 'undefined') return 'home';
  const existingTab = window.history.state?.tab;
  return VALID_TABS.has(existingTab) ? existingTab : 'home';
}

export function pushTabHistory(nextTab) {
  if (typeof window === 'undefined' || !VALID_TABS.has(nextTab)) return;
  ensureListener();
  if (nextTab === currentTab) return;

  currentTab = nextTab;
  currentSeq += 1;
  window.history.pushState({ pwSeq: currentSeq, tab: nextTab }, '');
}

/**
 * Registers an open modal/drawer/sheet with the browser/phone Back button.
 * - Pressing Android/browser Back closes the top-most open modal instead of quitting.
 * - Closing via UI buttons cleans up the synthetic history entry without changing pages.
 */
export function useModalBackHandler(isOpen, onClose) {
  const modalId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    ensureListener();

    if (pendingCleanupTimers.has(modalId)) {
      clearTimeout(pendingCleanupTimers.get(modalId));
      pendingCleanupTimers.delete(modalId);
    }

    mountedModalIds.add(modalId);
    poppedByHardwareIds.delete(modalId);

    const existingIdx = modalStack.findIndex((m) => m.id === modalId);
    if (existingIdx === -1) {
      currentSeq += 1;
      const entry = {
        id: modalId,
        seq: currentSeq,
        onClose: () => onCloseRef.current?.(),
      };
      modalStack.push(entry);
      if (window.history.state?.modalId !== modalId) {
        window.history.pushState(
          { pwSeq: currentSeq, tab: currentTab, modalId },
          ''
        );
      }
    }

    return () => {
      mountedModalIds.delete(modalId);

      // Defer cleanup slightly to remain safe under React StrictMode double-effects
      const timer = setTimeout(() => {
        pendingCleanupTimers.delete(modalId);
        if (mountedModalIds.has(modalId)) return;

        const idx = modalStack.findIndex((m) => m.id === modalId);
        if (idx !== -1) {
          modalStack.splice(idx, 1);
        }

        if (poppedByHardwareIds.has(modalId)) {
          poppedByHardwareIds.delete(modalId);
          return;
        }

        if (window.history.state?.modalId === modalId) {
          suppressPopCount += 1;
          window.history.back();
        }
      }, 40);

      pendingCleanupTimers.set(modalId, timer);
    };
  }, [isOpen, modalId]);
}
