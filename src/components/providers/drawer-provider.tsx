import { Drawer } from "@mantine/core";
import { ReactNode, createContext, useContext, useState } from "react";

export interface IDrawerContext {
  setDrawerState: React.Dispatch<React.SetStateAction<IDrawerState>>;
  drawerState: IDrawerState;
  close: () => void;
  openDrawer: (config: Omit<IDrawerState, "opened">) => void;
  closeDrawer: () => void;
  size?: number;
}

interface IDrawerState {
  opened: boolean;
  component: null | ReactNode;
  id?: null | string | number;
  onClose?: () => void;
  size?: number | string;
  position?: "left";
}

export const DrawerContext = createContext<IDrawerContext | null>(null);

export const useDrawerContext = () => {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error("useDrawerContext must be used within DrawerProvider");
  }
  return context;
};
const initialvalues = {
  opened: false,
  component: null,
  id: null,
  onclose: () => {},
};
function DrawerProvider({ children }: { children: ReactNode }) {
  const [drawerState, setDrawerState] = useState<IDrawerState>(initialvalues);
  const close = () => {
    setDrawerState(initialvalues);
  };

  const openDrawer = (config: Omit<IDrawerState, "opened">) => {
    setDrawerState({
      ...config,
      opened: true,
    });
  };

  const closeDrawer = () => {
    setDrawerState(initialvalues);
  };

  return (
    <DrawerContext.Provider
      value={{ setDrawerState, close, drawerState, openDrawer, closeDrawer }}
    >
      <Drawer.Root
        opened={drawerState.opened}
        onClose={close}
        position={drawerState.position ?? "right"}
        className="relative"
        offset={8}
        radius="md"
        transitionProps={{
          transition: "fade-left",
          duration: 150,
          timingFunction: "linear",
        }}
        size={drawerState.size}
      >
        <Drawer.Overlay className="flex">
          {/* <div className="w-[52px] h-[52px] bg-white rounded-full grid place-content-center absolute left-[65vw] self-center cursor-pointer">
            <IoMdClose size={24} color="#5E606A" />
          </div> */}
        </Drawer.Overlay>

        <Drawer.Content className="flex w-full">
          <Drawer.Body className="h-full flex flex-1 flex-col overflow-auto p-0 no-scrollbar">
            {drawerState.component}
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>

      {children}
    </DrawerContext.Provider>
  );
}

export default DrawerProvider;
