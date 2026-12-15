import type { ReactElement } from "react";
import "./Footer.css";
import { Link } from "react-router-dom";
import logo from "../../assets/CharisLogo.svg";
import { BsInstagram, BsFacebook, BsLinkedin } from "react-icons/bs";
import { FiTwitter } from "react-icons/fi";
import { portalRegister, portalSignIn, showFooterSignIn } from "../../distributorSignUp";
import { showFooterBlog } from "../Blog/launch";

const products = [
  { label: "Premium Date Fruit Syrup", to: "/product/syrup" },
  { label: "Multi Grain Cereal", to: "/product/grain" },
  { label: "Multi Grain Whole Meal", to: "/product/meal" },
  { label: "Oats Cereal Mix", to: "/product/oats" },
  { label: "Dates Seed Tea", to: "/product/date" },
] as const;

const year = new Intl.DateTimeFormat("en-NG", { year: "numeric", timeZone: "Africa/Lagos" }).format(new Date());

type FooterProps = Readonly<{ signIn?: boolean; blog?: boolean }>

export default function Footer({ signIn = showFooterSignIn, blog = showFooterBlog }: FooterProps): ReactElement {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__column footer__columnLeft">
          <Link to="/" className="footer__logoLink" onClick={() => { window.scrollTo(0, 0) }}>
            <img src={logo} alt="Charis Foods home" className="footer__logo" />
          </Link>
          <p className="footer__name">Charis Foods</p>
          <p className="footer__leftBottom">Functional and wholesome foods.</p>
        </div>
        <nav className="footer__column" aria-label="Products">
          <span className="footer__columnTitle">Products</span>
          {products.map((product) => (
            <Link key={product.to} className="footerColumnRow" to={product.to}>
              {product.label}
            </Link>
          ))}
        </nav>
        <nav className="footer__column" aria-label="Company">
          <span className="footer__columnTitle">Company</span>
          <Link className="footerColumnRow" to="/about">
            About Us
          </Link>
          {blog && (
            <Link className="footerColumnRow" to="/blog">
              Blog
            </Link>
          )}
          <Link className="footerColumnRow" to="/contact">
            Contact Us
          </Link>
        </nav>
        <nav className="footer__column" aria-label="Work with us">
          <span className="footer__columnTitle">Work with us</span>
          <Link className="footerColumnRow" to="/where">
            Where To Buy
          </Link>
          <Link className="footerColumnRow" to="/distributors">
            Distributors
          </Link>
          <Link className="footerColumnRow" to="/supermarkets">
            Supermarkets
          </Link>
          <a className="footerColumnRow" href={portalRegister}>
            Become a distributor
          </a>
          {signIn && (
            <a className="footerColumnRow" href={portalSignIn}>
              Distributor sign in
            </a>
          )}
        </nav>
        <div className="footer__column">
          <span className="footer__columnTitle footer__mobile">Social</span>
          <div className="footer__socials">
            <a href="https://www.instagram.com/charisfoodng/" target="_blank" rel="noreferrer" className="footer__social" aria-label="Charis Foods on Instagram">
              <BsInstagram aria-hidden="true" />
            </a>
            <a href="https://www.facebook.com/charisfoodng/" target="_blank" rel="noreferrer" className="footer__social" aria-label="Charis Foods on Facebook">
              <BsFacebook aria-hidden="true" />
            </a>
            <a href="https://www.twitter.com/charisfoodng/" target="_blank" rel="noreferrer" className="footer__social" aria-label="Charis Foods on Twitter">
              <FiTwitter aria-hidden="true" />
            </a>
            <a href="https://www.linkedin.com/company/charisfoodng/" target="_blank" rel="noreferrer" className="footer__social" aria-label="Charis Foods on LinkedIn">
              <BsLinkedin aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <span>Charis Foods &copy; {year}. All rights reserved.</span>
        <span className="footer__legal">Charis Foods is a registered trade mark of Pisonville Resources Ltd.</span>
      </div>
    </footer>
  );
}
