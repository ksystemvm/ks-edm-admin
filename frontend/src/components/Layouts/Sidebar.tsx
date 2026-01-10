import React from "react";
import { useConfig } from "../../core/context/ConfigContext";
import { Link } from "react-router-dom";

interface SidebarItemsProps {
  id: string;
  link?: string;
  label?: string;
  classes?: string;
  children?: React.ReactNode;
}

interface SidebarHeaderProps {
  label?: string;
  link?: string;
  children?: React.ReactNode;
  classes?: string;
}

interface SidebarFooterProps {
  label?: string;
  link?: string;
  children?: React.ReactNode;
  classes?: string;
}

export interface SidebarProps {
  header?: SidebarHeaderProps;
  items?: SidebarItemsProps[];
  footer?: SidebarFooterProps;
  classes?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  header, items, footer, classes
}) => {
  const { STYLES } = useConfig();
  const sideBar = STYLES.load().sidebar;

  return (
    <aside className={`w-64 p-4 space-y-4 ${sideBar?.aside ? sideBar.aside.element : ""} ${classes ? classes : "" }`}>
      <header className={`w-full `}>
        {header?.label ? 
        (
          header?.link ? 
          (
            <Link 
              to={header.link} 
              className={`text-xl font-bold ${sideBar?.header ? sideBar.header.element : ""} ${header?.classes ?? ""}`}
            >
              {header.label}
            </Link>
          ) : (
            <b
              className={`text-xl font-bold ${sideBar?.header ? sideBar.header.element : ""} ${header?.classes ?? ""}`}
            >
              {header.label}
            </b>
          )
        ) : (
          <>{header?.children}</>
        )
        }
      </header>
      <nav className={`w-full space-y-2 ${sideBar?.items ? sideBar.items.content : ""} `}>
        {items && items.map((item) => (
          <Link 
            key={item.id} 
            to={item.link ?? ""}
            className={`block p-2 rounded ${item.classes ?? ""} ${sideBar?.items ? sideBar.items.element : ""}`}
          >
            {item.label ? (
              <>{item.label}</>
            ) : (
              <>{item.children}</>
            )}
          </Link>
        ))}
      </nav>
      <footer className={`w-full`}>
        {footer?.label ? (
          footer?.link ? (
            <Link
              to={footer.link}
              className={`text-xl font-bold ${sideBar?.footer ? sideBar.footer.element : ""} ${footer?.classes ?? ""}`}
            >
              {footer.label}
            </Link>
          ) : (
            <b
              className={`text-xl font-bold ${sideBar?.footer ? sideBar.footer.element : ""} ${footer?.classes ?? ""}`}
            >
              {footer.label}
            </b>
          )
        ) : (
          <>{footer?.children}</>
        )}
      </footer>
    </aside>
  )
}