export interface NavbarItemProps {
  id: string;
  link?: string;
  label: string;
  classes?: {
    navbarItemContainer?: string;
    navbarItem?: string;
  }
}

export interface NavbarHeaderProps extends NavbarItemProps {}

export interface NavbarDividerProps extends NavbarItemProps {}

export type TNavbarDropdownItem =
  | ({ type: "dropdown-item" } & NavbarItemProps)
  | ({ type: "dropdown-header" } & NavbarHeaderProps)
  | ({ type: "dropdown-divider" } & NavbarDividerProps)
;

export interface NavbarDropdownProps {
  id: string;
  label: string;
  items: TNavbarDropdownItem[];
  classes?: {
    navbarDropdownContainer?: string;
    navbarDropdownMenu?: string;
    navbarDropdownButton?: string;
    navbarDropdownSpanTitle?: string;
    navbarDropdownSpanToggle?: string;
  }
}

export type TNavbarItem =
  | ({ type: "item" } & NavbarItemProps)
  | ({ type: "dropdown" } & NavbarDropdownProps)
;

export interface NavbarBrandProps {
  label: string;
  link?: string;
  classes?: {
    navbarBrandContainer?: string;
    navbarBrand?: string;
  }
}

export interface NavbarLogoProps {
  useImage: boolean;
  image?: string;
  label?: string;
  link?: string;
  classes?: {
    navbarLogoTextContainer?: string;
    navbarLogoText?: string;
  }
}

export interface NavbarProps {
  logo?: NavbarLogoProps;
  brand?: NavbarBrandProps | undefined;
  items: TNavbarItem[];
  classes?: {
    navbar_nav?: string;
    navbar_dual_container?: string;
    navbar_desktop_view?: string;
    navbar_content?: string;
  }
}
