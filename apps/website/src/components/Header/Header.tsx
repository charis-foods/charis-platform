import "./Header.css";
import { Link } from "react-router-dom";
import Logo from "../../assets/CharisLogo.svg";
import { BiChevronDown, BiMenu } from "react-icons/bi";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { showFooterBlog } from "../Blog/launch";

type Item = Readonly<{ label: string; to: string }>;
type Group = Readonly<{ label: string; items: readonly Item[] }>;

export const groupsFor = (blog: boolean): readonly Group[] => [
  {
    label: "Products",
    items: [
      { label: "Our Products", to: "/#products" },
      { label: "Premium Date Fruit Syrup", to: "/product/syrup" },
      { label: "Multi Grain Cereal", to: "/product/grain" },
      { label: "Multi Grain Whole Meal", to: "/product/meal" },
      { label: "Oats Cereal Mix", to: "/product/oats" },
      { label: "Dates Seed Tea", to: "/product/date" },
      { label: "Where To Buy", to: "/where" },
    ],
  },
  { label: "Work with us", items: [{ label: "Distributors", to: "/distributors" }, { label: "Supermarkets", to: "/supermarkets" }] },
  { label: "About", items: [{ label: "About Us", to: "/about" }, ...(blog ? [{ label: "Blog", to: "/blog" }] : [])] },
];

const ItemLink = ({ item, className, onClick }: Readonly<{ item: Item; className: string; onClick: () => void }>): ReactElement =>
  <Link className={className} to={item.to} onClick={onClick}>{item.label}</Link>;

export default function Header({ blog = showFooterBlog }: Readonly<{ blog?: boolean }>): ReactElement {
  const groups = groupsFor(blog);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);
  const phoneMenu = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const close = (): void => { setVisible(false) };

  useEffect(() => {
    if (!visible) return undefined;
    const outside = (event: PointerEvent): void => {
      if (event.target instanceof Node && !phoneMenu.current?.contains(event.target)) setVisible(false);
    };
    const escape = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      setVisible(false);
      menuButton.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [visible]);

  useEffect(() => {
    if (open === null) return undefined;
    const outside = (event: MouseEvent): void => { if (nav.current !== null && event.target instanceof Node && !nav.current.contains(event.target)) setOpen(null) };
    const escape = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      buttons.current[open]?.focus();
      setOpen(null);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <header className="header">
      <div className="header__left">
        <Link to="/" className="header__logoLink">
          <img src={Logo} alt="Charis Foods home" className="header__logo" />
        </Link>
      </div>
      <nav className="header__right" aria-label="Main" ref={nav}>
        <Link className="header__button header__nav" to="/" onClick={() => { setOpen(null) }}>
          Home
        </Link>
        {groups.map((group) => {
          const id = `header-group-${group.label.toLowerCase().replace(/\s+/g, "-")}`;
          const isOpen = open === group.label;
          return (
            <div key={group.label} className="header__group">
              <button
                type="button"
                className="header__button header__nav header__groupButton"
                aria-expanded={isOpen}
                aria-controls={id}
                ref={(element) => { buttons.current[group.label] = element }}
                onClick={() => { setOpen(isOpen ? null : group.label) }}
              >
                {group.label}
                <BiChevronDown aria-hidden="true" className={isOpen ? "header__chevron header__chevron--open" : "header__chevron"} />
              </button>
              {isOpen && (
                <ul className="header__dropdown" id={id}>
                  {group.items.map((item) => (
                    <li key={item.label}>
                      <ItemLink item={item} className="header__dropdownItem" onClick={() => { setOpen(null) }} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        <Link className="header__button" to="/contact" onClick={() => { setOpen(null) }}>
          Get In Touch
        </Link>
      </nav>
      <div className="header__menuIcon" ref={phoneMenu}>
        <button
          ref={menuButton}
          type="button"
          className="header__menuButton"
          aria-label="Menu"
          aria-expanded={visible}
          aria-controls="header-menu"
          onClick={() => { setVisible(!visible) }}
        >
          <BiMenu aria-hidden="true" />
        </button>
        {visible && (
          <nav className="header__menuItems" id="header-menu" aria-label="Menu">
            <Link className="header__menuItem" to="/" onClick={close}>
              Home
            </Link>
            {groups.map((group) => (
              <div key={group.label} className="header__menuGroup" role="group" aria-label={group.label}>
                <span className="header__menuHeading">{group.label}</span>
                {group.items.map((item) => <ItemLink key={item.label} item={item} className="header__menuItem header__menuSub" onClick={close} />)}
              </div>
            ))}
            <Link className="header__menuItem" to="/contact" onClick={close}>
              Get in Touch
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
