import type React from "react";
import { type NavbarProps } from "../components/Navbar/NavbarTypes";
import { Navbar } from "../components/Navbar/Navbar";
import { Sidebar, type SidebarProps } from "../components/Layouts/Sidebar";

interface DashboardProps extends React.HTMLAttributes<HTMLDivElement> {
  sidebar?: SidebarProps;
  navbar?: NavbarProps;
  children?: React.ReactNode;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  sidebar, navbar, children
}) => {
  return (
    <div className="dashboard">
      <Sidebar 
        header={sidebar?.header}
        items={sidebar?.items}
        footer={sidebar?.footer}
        classes={sidebar?.classes}
      />
      <div className="w-full">
        <div className="w-full">
          <Navbar 
            logo={navbar?.logo} 
            brand={navbar?.brand}
            items={navbar?.items ?? []}
            classes={navbar?.classes}
          />
        </div>
        <div className="w-full">
          { children }
        </div>
      </div>
    </div>
  )
}