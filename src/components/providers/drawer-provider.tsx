import { CloseButton, Drawer, Modal } from "@mantine/core";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "../../contexts/auth-context";
import { Button } from "../ui/mantine/button";
import { gray } from "../ui/tokens";

export interface IDrawerContext {
  setDrawerState: React.Dispatch<React.SetStateAction<IDrawerState>>;
  drawerState: IDrawerState;
  /** Closes now, whatever the content says (after a save). */
  close: () => void;
  openDrawer: (config: Omit<IDrawerState, "opened">) => void;
  /** Closes now, whatever the content says (after a save). */
  closeDrawer: () => void;
  /** Closes unless the content has unsaved changes; then asks first
   *  (a click outside, Esc, the close button, a form's Cancel). */
  requestClose: () => void;
  /** Content reports unsaved changes; see {@link useDrawerDirty}. */
  setDirty: (dirty: boolean) => void;
  size?: number;
}

/**
 * Named drawer widths. Pixel caps (never wider than the screen) keep forms
 * snug on large monitors instead of stretching to a percentage.
 *   sm — detail panels / short forms · md — detail + actions, 1–2 column
 *   forms · lg — multi-section two-column forms · xl — long wizards
 */
export type DrawerSize = "sm" | "md" | "lg" | "xl";
const DRAWER_WIDTH: Record<DrawerSize, string> = {
  sm: "min(520px, 100vw)",
  md: "min(680px, 100vw)",
  lg: "min(840px, 100vw)",
  xl: "min(1080px, 100vw)",
};
const resolveSize = (size?: number | string) =>
  typeof size === "string" && size in DRAWER_WIDTH
    ? DRAWER_WIDTH[size as DrawerSize]
    : size;

interface IDrawerState {
  opened: boolean;
  component: null | ReactNode;
  id?: null | string | number;
  /** Runs whenever the drawer closes, however it closes. */
  onClose?: () => void;
  /** A named width (preferred) or any Mantine size. */
  size?: DrawerSize | number | string;
  position?: "left";
  /** The drawer's accessible name, e.g. "Register a client". */
  title?: string;
  /** Adds a close button, for content that has no header of its own. */
  withCloseButton?: boolean;
}

/** What `openDrawer` takes. */
export type DrawerConfig = Omit<IDrawerState, "opened">;

export const DrawerContext = createContext<IDrawerContext | null>(null);

export const useDrawerContext = () => {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error("useDrawerContext must be used within DrawerProvider");
  }
  return context;
};

/**
 * Tell the drawer this form has unsaved input, so a click outside, Esc,
 * the close button or a page refresh asks before throwing it away.
 * Returns the drawer's asking close, for the form's own Cancel button
 * (`undefined` outside a drawer).
 */
export const useDrawerDirty = (dirty: boolean) => {
  const context = useContext(DrawerContext);
  const setDirty = context?.setDirty;
  // A layout effect, so the drawer knows before the next key press: typing
  // a letter and pressing Esc straight after must still ask.
  useLayoutEffect(() => {
    if (!setDirty) return;
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);
  return context?.requestClose;
};

const CLOSED: IDrawerState = { opened: false, component: null, id: null };

function DrawerProvider({ children }: { children: ReactNode }) {
  const [drawerState, setDrawerState] = useState<IDrawerState>(CLOSED);
  const [dirty, setDirtyState] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // The latest `onClose`, so closing never runs a stale one.
  const onCloseRef = useRef<(() => void) | undefined>(undefined);
  onCloseRef.current = drawerState.onClose;

  const closeDrawer = useCallback(() => {
    const onClose = onCloseRef.current;
    onCloseRef.current = undefined;
    setDrawerState(CLOSED);
    setDirtyState(false);
    setConfirming(false);
    onClose?.();
  }, []);

  const openDrawer = useCallback((config: Omit<IDrawerState, "opened">) => {
    setDirtyState(false);
    setConfirming(false);
    setDrawerState({ ...config, opened: true });
  }, []);

  // What requestClose reads: set as soon as a form reports, not on the
  // provider's next render.
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const requestClose = useCallback(() => {
    if (dirtyRef.current) setConfirming(true);
    else closeDrawer();
  }, [closeDrawer]);

  // Esc closes the drawer only when pressed inside it, or with nothing
  // focused and nothing open on top. Mantine's own Esc listens on the whole
  // window, so a dialog opened from the drawer (Edit, Pledge) would take
  // the drawer with it. An open dropdown marks its Esc as its own.
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!drawerState.opened || confirming) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing) return;
      const target = e.target as HTMLElement | null;
      if (target?.getAttribute?.("data-mantine-stop-propagation") === "true") {
        return;
      }
      const content = contentRef.current;
      const inside = !!target && !!content?.contains(target);
      const unfocused =
        !target ||
        target === document.body ||
        target === document.documentElement;
      const onTop = [...document.querySelectorAll('[role="dialog"]')].every(
        (dialog) => dialog === content,
      );
      if (inside || (unfocused && onTop)) requestClose();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [drawerState.opened, confirming, requestClose]);

  const setDirty = useCallback((next: boolean) => {
    dirtyRef.current = next;
    setDirtyState(next);
  }, []);

  // Unsaved input also survives a refresh or a closed tab only by asking.
  useEffect(() => {
    if (!dirty || !drawerState.opened) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, drawerState.opened]);

  // The drawer lives outside the routed page, so it would otherwise survive
  // navigation and persona switches — and e.g. an open "New pledge" drawer
  // would then submit under the new role and get a 403 (FE-3).
  const pathname = usePathname();
  const { user } = useAuth();
  const context = useRef({ pathname, role: user?.role });
  useEffect(() => {
    const prev = context.current;
    if (prev.pathname !== pathname || prev.role !== user?.role) {
      closeDrawer();
    }
    context.current = { pathname, role: user?.role };
  }, [pathname, user?.role, closeDrawer]);

  return (
    <DrawerContext.Provider
      value={{
        setDrawerState,
        close: closeDrawer,
        drawerState,
        openDrawer,
        closeDrawer,
        requestClose,
        setDirty,
      }}
    >
      <Drawer.Root
        opened={drawerState.opened}
        onClose={requestClose}
        position={drawerState.position ?? "right"}
        className="relative"
        // Flush to the viewport: full height, anchored to the screen edge.
        offset={0}
        radius={0}
        // Esc is handled above.
        closeOnEscape={false}
        transitionProps={{
          transition: drawerState.position === "left" ? "fade-right" : "fade-left",
          duration: 150,
          timingFunction: "ease-out",
        }}
        size={resolveSize(drawerState.size)}
      >
        <Drawer.Overlay backgroundOpacity={0.32} color={gray[900]} blur={0} />

        <Drawer.Content
          ref={contentRef}
          aria-label={drawerState.title}
          className="flex h-[100dvh] w-full max-w-full !rounded-none !border-0 !shadow-[-24px_0_48px_-24px_rgba(21,26,23,0.28)]"
        >
          {drawerState.withCloseButton && (
            <CloseButton
              onClick={requestClose}
              aria-label="Close"
              size="lg"
              radius="md"
              className="!absolute right-3 top-3 z-20 !bg-white/80 !text-gray-500 backdrop-blur hover:!bg-gray-100 hover:!text-gray-800"
            />
          )}
          <Drawer.Body className="h-full flex flex-1 flex-col overflow-auto p-0 no-scrollbar bg-white">
            {drawerState.component}
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>

      <Modal
        opened={confirming}
        onClose={() => setConfirming(false)}
        title="Discard your changes?"
        centered
        size="sm"
        radius="lg"
        zIndex={400}
      >
        <p className="text-sm text-gray-600">
          What you&apos;ve entered here hasn&apos;t been saved, and will be
          lost if you close.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="default"
            onClick={() => setConfirming(false)}
            data-autofocus
          >
            Keep editing
          </Button>
          <Button variant="danger" onClick={closeDrawer}>
            Discard
          </Button>
        </div>
      </Modal>

      {children}
    </DrawerContext.Provider>
  );
}

export default DrawerProvider;
