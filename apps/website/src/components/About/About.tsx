import type { ReactElement } from "react";
import { useAos } from "../../aos";
import aboutImage from "../../assets/About.png";
import "./About.css";
import { useNavigate } from "react-router-dom";
import Bag from "../../assets/Bag.svg";

export default function About(): ReactElement {
  const navigate = useNavigate();
  useAos();

  return (
    <div className="about">
      <div className="about__section" data-aos="fade-up-left">
        <div className="about__header">
          <span className="about__headerLearn">Learn more</span>
          <span className="about__headerText">About Us</span>
        </div>
        <p className="about__content" >
          Charis foods is a registered trade mark of Pisonville resources LTD.
          We are a Nigerian brand with a passion to create and bring to market
          functional and wholesome foods using locally sourced raw materials.
        </p>
        <div className="about__button" onClick={() => { void navigate("/about") }}>
          <div className="about__buttonIconContainer">
            <img src={Bag} alt="" className="about__bagIcon" />
          </div>
          <span className="about__buttonText">Learn More</span>
        </div>
      </div>
      <img
        src={aboutImage}
        alt=""
        className="about__image"
      />
    </div>
  );
}

