import type { ReactElement } from "react";
import aboutImage from "../../assets/Oats1.webp";
import "./About.css";
import { Link } from "react-router-dom";
import Bag from "../../assets/Bag.svg";

export default function About(): ReactElement {

  return (
    <div className="about">
      <div className="about__section">
        <div className="about__header">
          <span className="about__headerLearn">Learn more</span>
          <h2 className="about__headerText">About Us</h2>
        </div>
        <p className="about__content" >
          Charis foods is a registered trade mark of Pisonville resources LTD.
          We are a Nigerian brand with a passion to create and bring to market
          functional and wholesome foods using locally sourced raw materials.
        </p>
        <Link className="about__button" to="/about">
          <div className="about__buttonIconContainer">
            <img src={Bag} alt="" className="about__bagIcon" />
          </div>
          <span className="about__buttonText">Learn More</span>
        </Link>
      </div>
      <img
        src={aboutImage}
        alt="A pack of Charis Oats Cereal Mix"
        className="about__image"
      />
    </div>
  );
}

