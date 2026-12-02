import {
  Autocomplete,
  Button,
  Checkbox,
  createTheme,
  Drawer,
  Loader,
  Menu,
  Modal,
  MultiSelect,
  NumberInput,
  PasswordInput,
  Popover,
  Select,
  Switch,
  Tabs,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { colors } from "./colors";
import { RingLoader } from "./mantine/loader/ring-loader";
import { gray } from "./tokens";

import buttonStyles from "./mantine/button/button.module.css";
import textInputStyles from "./mantine/TextInput/text-input.module.css";
import checkboxStyles from "./mantine/checkbox/checkbox.module.css";
import passwordInputStyles from "./mantine/password-input/password-input.module.css";
import selectStyles from "./mantine/select/select.module.css";
import textareaStyles from "./mantine/textarea/textarea.module.css";
import overlayStyles from "./mantine/overlays/overlays.module.css";

/* Modals and drawers share one quiet overlay: gray-900 wash, no blur. */
const overlayProps = { backgroundOpacity: 0.32, color: gray[900], blur: 0 };

export const theme = createTheme({
  colors,
  black: gray[900],
  primaryColor: "brand",
  primaryShade: 6,
  cursorType: "pointer",
  fontFamily: "var(--font-geist), ui-sans-serif, system-ui, sans-serif",
  fontFamilyMonospace: "var(--font-geist-mono), ui-monospace, monospace",
  headings: {
    fontFamily: "var(--font-geist), ui-sans-serif, system-ui, sans-serif",
    fontWeight: "600",
  },
  defaultRadius: "md",
  radius: { xs: "4px", sm: "6px", md: "8px", lg: "12px", xl: "16px" },
  shadows: {
    xs: "var(--shadow-xs)",
    sm: "var(--shadow-sm)",
    md: "var(--shadow-md)",
    lg: "var(--shadow-lg)",
    xl: "var(--shadow-lg)",
  },
  components: {
    Button: Button.extend({
      classNames: buttonStyles,
      // Ring spinner in the button's text colour (see ring-loader).
      defaultProps: { loaderProps: { type: "ring", color: "currentColor" } },
    }),
    TextInput: TextInput.extend({
      classNames: textInputStyles,
    }),
    NumberInput: NumberInput.extend({
      classNames: textInputStyles,
    }),
    // Date fields share the text-input spec so they line up in forms.
    DateInput: DateInput.extend({
      classNames: textInputStyles,
    }),
    Autocomplete: Autocomplete.extend({
      classNames: selectStyles,
    }),
    Checkbox: Checkbox.extend({
      classNames: checkboxStyles,
    }),
    PasswordInput: PasswordInput.extend({
      classNames: passwordInputStyles,
    }),
    Select: Select.extend({
      classNames: selectStyles,
    }),
    MultiSelect: MultiSelect.extend({
      classNames: selectStyles,
    }),
    Textarea: Textarea.extend({
      classNames: textareaStyles,
    }),
    Modal: Modal.extend({
      defaultProps: {
        radius: "lg",
        padding: "lg",
        overlayProps,
        transitionProps: { transition: "fade", duration: 150 },
      },
      classNames: {
        content: overlayStyles.modalContent,
        header: overlayStyles.modalHeader,
        title: overlayStyles.modalTitle,
        close: overlayStyles.modalClose,
      },
    }),
    Drawer: Drawer.extend({
      // Drawers sit flush to the viewport edge — no offset, no rounding.
      defaultProps: {
        padding: "lg",
        offset: 0,
        radius: 0,
        overlayProps,
      },
      classNames: {
        content: overlayStyles.modalContent,
        header: overlayStyles.modalHeader,
        title: overlayStyles.modalTitle,
        close: overlayStyles.modalClose,
      },
    }),
    Menu: Menu.extend({
      defaultProps: {
        shadow: "lg",
        radius: "md",
        transitionProps: { transition: "fade", duration: 120 },
      },
      classNames: {
        dropdown: overlayStyles.menuDropdown,
        item: overlayStyles.menuItem,
        label: overlayStyles.menuLabel,
        divider: overlayStyles.menuDivider,
      },
    }),
    Popover: Popover.extend({
      defaultProps: {
        shadow: "lg",
        radius: "md",
      },
      classNames: {
        dropdown: overlayStyles.popoverDropdown,
      },
    }),
    Tooltip: Tooltip.extend({
      defaultProps: {
        openDelay: 150,
        transitionProps: { transition: "fade", duration: 100 },
      },
      classNames: {
        tooltip: overlayStyles.tooltip,
      },
    }),
    // One spinner app-wide: the thin ring (registered as a custom loader).
    Loader: Loader.extend({
      defaultProps: {
        color: "brand",
        type: "ring",
        loaders: { ...Loader.defaultLoaders, ring: RingLoader },
      },
    }),
    Switch: Switch.extend({
      defaultProps: { color: "brand" },
    }),
    Tabs: Tabs.extend({
      defaultProps: { color: "brand" },
    }),
  },
});
