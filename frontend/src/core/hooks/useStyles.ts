import { useState } from "react";
import { deepMergeStrings } from "../../utils/deepMerge";

export interface StyleElementProps {
  element?: string;
}

export interface StyleElementContentProps {
  content?: string;
  element?: string;
}

interface StyleInputProps {
  container?: StyleElementProps;
  label?: StyleElementContentProps;
  input?: {
    base?: StyleElementContentProps;
    input?: StyleElementContentProps;
    rightButton?: StyleElementProps;
  }
  error?: StyleElementContentProps;
  helperText?: StyleElementContentProps;
}

interface StyleButtonProps {
  base?: StyleElementProps;
  variants?: {
    primary?: StyleElementProps;
    secondary?: StyleElementProps;
    primaryOutlined?: StyleElementProps;
    secondaryOutlined?: StyleElementProps;
  }
}

interface StyleSidebarProps {
  aside?: StyleElementProps;
  header?: StyleElementProps;
  items?: StyleElementContentProps;
  footer?: StyleElementProps;
}

export interface StylesProps {
  input?: StyleInputProps;
  button?: StyleButtonProps;
  buttonSection?: StyleElementProps;
  sidebar?: StyleSidebarProps;
}

export const useStyles = () => { 
  const defaultStyles: StylesProps = {
    input: {
      container: {
        element: "flex flex-col w-full",
      },
      label: {
        content: "px-2 py-1",
        element: "text-sm",
      },
      input: {
        base: {
          content: "relative w-full rounded-md",
          element: "px-4 py-2 text-lg font-light outline-0 w-full rounded-md",
        },
        input: {
          content: "border-purple-300 focus-within:outline-purple-700 border-2 transition-colors",
          element: "text-zinc-700", 
        },
        rightButton: {
          element: "cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 z-10 text-zinc-300 hover:text-zinc-400 transition-colors"
        },
      },
      error: {
        content: "px-2",
        element: "text-xs font-bold select-none text-red-700" ,
      },
      helperText: {
        content: "px-2",
        element: "font-semibold text-xs text-purple-400",
      }
    },
    button: {
      base: {
        element: "px-4 py-3 text-sm lg:text-[1em] rounded w-full cursor-pointer text-nowrap overflow-x-hidden text-ellipsis", 
      },
      variants: {
        primary: {
          element: "bg-purple-500 text-white hover:bg-purple-700 active:bg-purple-600"
        },
        secondary: {
          element: "bg-gray-500 text-white hover:bg-gray-700 active:bg-gray-600"
        }
      }
    },
    buttonSection: {
      element: "grid gap-4",
    },
    sidebar: {
      aside: {
        element: "bg-gray-800"
      }
    }
  }

  const [styles, setStyles] = useState<StylesProps>(defaultStyles)

  const setCustomStyles = (customStyles: StylesProps, replace: boolean = false) => {
    if (replace) {
      setStyles(customStyles);
    } else {
      const mergeStyles = deepMergeStrings(defaultStyles, customStyles);
      setStyles(mergeStyles);
    }
  }

  return { styles, setCustomStyles }

}