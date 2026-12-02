import {
  PasswordInput as MantinePasswordInput,
  PasswordInputProps,
} from "@mantine/core";
import { Eye, EyeSlash } from "iconsax-reactjs";
import { gray } from "../../tokens";

export const PasswordInput = (props: PasswordInputProps) => {
  return (
    <MantinePasswordInput
      {...props}
      visibilityToggleIcon={({ reveal }) =>
        reveal ? (
          <EyeSlash size={16} color={gray[500]} />
        ) : (
          <Eye size={16} color={gray[500]} />
        )
      }
    />
  );
};
