import React, { useEffect } from "react";
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from "framer-motion";
import { useDropdownContext } from "../../core/context/DropdownContext";

import * as NavbarTypes from "./NavbarTypes";

export const Navbar: React.FC<NavbarTypes.NavbarProps> = ({
  logo, brand, items, classes,
}) => {

  return (
    <nav className={`bg-amber-600 w-full ${classes?.navbar_nav ?? ""}`}>
      {/* Navbar Dual Container */}
      <div className={`flex flex-col ${classes?.navbar_dual_container ?? ""}`}>
        {/* Navbar Main Container */}
        <div className={`${`w-full`}`}>
          {/* Navbar Desktop View */}
          <div className={`px-4 ${classes?.navbar_desktop_view ?? ""}`}>
            {/* Navbar Content*/}
            <div className={`py-2 flex space-x-4 ${classes?.navbar_content ?? ""}`}>
              {/* Navbar Brand Content */}
              <div className={`flex flex-row space-x-2`}>
                {logo && (
                <NavbarLogo 
                  link={logo.link}
                  label={logo.label}
                  image={logo.image}
                  useImage={logo.useImage}
                />)}
                {brand && (
                <NavbarBrand
                  link={brand.link}
                  label={brand.label}
                  classes={{
                    navbarBrandContainer:``,
                    navbarBrand:``
                  }}
                />)}
              </div>
              <ul className={``}>
                {items.map((item) => {
                  switch (item.type) {
                    case "item":
                      return(
                        <NavbarItem 
                          key={item.id}
                          id={item.id} 
                          label={item.label} 
                          link={item.link} 
                          classes={item.classes} 
                        />
                      )
                      break;
                    case 'dropdown':
                      return(
                        <NavbarDropdown
                          key={item.id}
                          props={item}
                        >
                          {item.items.map((dp) => {
                            switch (dp.type) {
                              case 'dropdown-item':
                                return(
                                  <NavbarDropdownItem
                                    key={dp.id}
                                    id={dp.id}
                                    link={dp.link}
                                    label={dp.label}
                                    classes={dp.classes}
                                  />
                                )
                                break;
                              case 'dropdown-header':
                                return (
                                  <NavbarDropdownHeader
                                    key={dp.id} 
                                    id={dp.id}
                                    label={dp.label}
                                    classes={dp.classes}
                                  />
                                )
                                break;
                              case 'dropdown-divider':
                                return (
                                  <NavbarDropdownDivider
                                    key={dp.id}
                                    id={dp.id}
                                    label=""
                                    classes={dp.classes}
                                  />
                                )
                                break;
                            }
                          })}
                        </NavbarDropdown>
                      )
                    default:
                      break;
                  }

                })}
              </ul>
            </div>
          </div>
        </div>
        {/* Navbar Mobile View */}

      </div>
    </nav>

  )
}

export const NavbarBrand: React.FC<NavbarTypes.NavbarBrandProps> = ({ label, link, classes }) => {
  return (
    <div className={classes?.navbarBrandContainer}>
      <Link 
        to={link ?? "#"}
        className={`font-semibold text-white ${classes?.navbarBrand}`}
      >
        {label}
      </Link>
    </div>
  )
}

export const NavbarLogo: React.FC<NavbarTypes.NavbarLogoProps> = ({ useImage = false, image, label, link, classes }) => {
  return (
    <>
      {(useImage && image) ? (
        <div></div>
      ) : (
        <div className={classes?.navbarLogoTextContainer}>
          <Link 
            to={link ?? "#"}
            className={classes?.navbarLogoText}
          >
            {label}
          </Link>
        </div>
      )}
    </>
  )
}

export const NavbarItem: React.FC<NavbarTypes.NavbarItemProps> = ({ id, link, label, classes }) => {
  return (
    <>
      <li key={id} className={classes?.navbarItemContainer}>
        <Link
          to={link ?? "#"}
          className={classes?.navbarItem}
        >
          {label}
        </Link>
      </li>
    </>
  )
}

export const NavbarDropdown: React.FC<{children: React.ReactNode, props: NavbarTypes.NavbarDropdownProps}> = ({ children, props }) => {
  const { openDropdown, toggle } = useDropdownContext()
  
  const location = useLocation()
  useEffect(() => {
    toggle("")
  }, [location])

  const dropdownVariants = {
    hidden: { opacity: 0, y: 0 },
    visible: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 0 },
  }

  return (
    <>
      <li key={props.id} className={`relative ${props.classes?.navbarDropdownContainer}`}>
        <button 
          type="button"
          className={`${props.classes?.navbarDropdownButton}`}
          onClick={() => {toggle(props.id)}}
          // onBlur={() => toggle("")}
        >
          <span className={`${props.classes?.navbarDropdownSpanTitle}`}>{props.label}</span><span className={`${props.classes?.navbarDropdownSpanToggle}`}>▾</span>
        </button>
        <AnimatePresence>
          {openDropdown === props.id && (
            <motion.ul
              initial="hidden"
              animate="visible"
              exit="exit"
              variants={dropdownVariants}
              className={`${props.classes?.navbarDropdownMenu}`}
            >
              {children}
            </motion.ul>
          )}
        </AnimatePresence>
      </li>
    </>
  )
}

export const NavbarDropdownItem: React.FC<NavbarTypes.NavbarItemProps> = ({ id, link, label, classes }) => {
  return (
    <>
      <li key={id} className={`${classes?.navbarItemContainer}`}>
        <Link
          to={link ?? "#"}
          className={`${classes?.navbarItem}`}
        >
          {label}
        </Link>
      </li>
    </>
  )
}

export const NavbarDropdownHeader: React.FC<NavbarTypes.NavbarHeaderProps> = ({ id, label, classes }) => {
  return (
    <>
      <li key={id} className={`${classes?.navbarItemContainer}`}>
        <b
          className={`${classes?.navbarItem}`}
        >
          {label.toUpperCase()}
        </b>
      </li>
    </>
  )
}

export const NavbarDropdownDivider: React.FC<NavbarTypes.NavbarDividerProps> = ({ id, classes }) => {
  return (
    <>
      <li key={id} className={`${classes?.navbarItemContainer}`}>
        <hr className={`${classes?.navbarItem}`} />
      </li>
    </>
  )
}








// export interface NavbarProps {
//   label?: string;
//   links: { href: string; label: string }[];
//   userMenu: { label: string; icon?: string, items?:  }
// }

// export const Navbar: React.FC<NavbarProps> = ({ label = "My App", links }) => {
//   return (
//     <nav className={`bg-gray-800 p-4 shadow-lg`}>
//       <div className={`container mx-auto`}>
//         <div className={`flex justify-between items-center py-2`}>
//           <div>
//             {label}
//             <div className={`space-x-4`}>
//               {links.map((link, index) => (
//                 <a 
//                   key={index}
//                   href={link.href}
//                   className={`text-gray-300 hover:bg-gray-700 hover:text-white px-3 py-2 rounded-md text-sm font-medium`}
//                 >
//                   {link.label}
//                 </a>
//               ))}
//             </div>
//           </div>

//         </div>
//       </div>
//     </nav>
//   )
// }