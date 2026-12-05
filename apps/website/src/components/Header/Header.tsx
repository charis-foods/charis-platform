import "./Header.css";
import { useNavigate } from "react-router-dom";
import Logo from "../../assets/CharisLogo.svg";
import { BiMenu } from "react-icons/bi";
import { useState, type ReactElement } from "react";

export default function Header(): ReactElement {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);

  return (
    <div className="header">
      <div className="header__left">
        <img
          src={Logo}
          alt=""
          className="header__logo"
          onClick={() => { void navigate("/") }}
        />
        <div
        >
          
        </div>
      </div>
      <div className="header__right">
        <div
          className="header__button header__nav"
          onClick={() => { void navigate("/") }}
        >
          Home
        </div>
        <a
          href="#products"
          style={{ textDecoration: "none" }}
          onClick={() => { void navigate("/") }}
        >
          <div className="header__button header__nav">Our Products</div>
        </a>
        <div
          className="header__button header__nav"
          onClick={() => { void navigate("/about") }}
        >
          About Us
        </div>
        <div
          className="header__button header__nav"
          onClick={() => { void navigate("/where") }}
        >
          Where To Buy
        </div>
        <div className="header__button" onClick={() => { void navigate("/contact") }}>
          Get In Touch
        </div>
      </div>
      <div className="header__menuIcon">
        <BiMenu onClick={() => { setVisible(!visible) }} />
        {visible && (
          <div className="header__menuItems">
            <span
              className="header__menuItem"
              onClick={() => {
                setVisible(false);
                void navigate("/");
              }}
            >
              Home
            </span>
            <a
              href="#products"
              className="header__menuItem"
              style={{ textDecoration: "none", color: "black" }}
              onClick={() => {
                setVisible(false);
                void navigate("/");
              }}
            >
              Our Products
            </a>
            <span
              className="header__menuItem"
              onClick={() => {
                setVisible(false);
                void navigate("/about");
              }}
            >
              About Us
            </span>
            <span
              className="header__menuItem"
              onClick={() => {
                setVisible(false);
                void navigate("/where");
              }}
            >
              Where To Buy
            </span>
            <span
              className="header__menuItem"
              onClick={() => {
                setVisible(false);
                void navigate("/contact");
              }}
            >
              Get in Touch
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

