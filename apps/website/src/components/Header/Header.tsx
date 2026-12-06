import "./Header.css";
import { Link } from "react-router-dom";
import Logo from "../../assets/CharisLogo.svg";
import { BiMenu } from "react-icons/bi";
import { useState, type ReactElement } from "react";
import { portalRegister } from "../../distributorSignUp";

const links = [
  { label: "Home", to: "/" },
  { label: "Our Products", to: "/#products" },
  { label: "About Us", to: "/about" },
  { label: "Where To Buy", to: "/where" },
] as const;

export default function Header(): ReactElement {
  const [visible, setVisible] = useState(false);
  const close = (): void => { setVisible(false) };

  return (
    <header className="header">
      <div className="header__left">
        <Link to="/" className="header__logoLink">
          <img src={Logo} alt="Charis Foods home" className="header__logo" />
        </Link>
      </div>
      <nav className="header__right" aria-label="Main">
        {links.map((link) => (
          <Link key={link.to} className="header__button header__nav" to={link.to}>
            {link.label}
          </Link>
        ))}
        <a className="header__button header__nav" href={portalRegister}>
          Become a distributor
        </a>
        <Link className="header__button" to="/contact">
          Get In Touch
        </Link>
      </nav>
      <div className="header__menuIcon">
        <button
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
            {links.map((link) => (
              <Link key={link.to} className="header__menuItem" to={link.to} onClick={close}>
                {link.label}
              </Link>
            ))}
            <a className="header__menuItem" href={portalRegister} onClick={close}>
              Become a distributor
            </a>
            <Link className="header__menuItem" to="/contact" onClick={close}>
              Get in Touch
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
