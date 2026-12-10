import type { ReactElement } from "react";
import { useAos } from "../../aos";
import aboutUsImage from "../../assets/AboutUs.webp";
import syrup1Image from "../../assets/Syrup1.webp";
import oats1Image from "../../assets/Oats1.webp";
import ladyWithABabyImage from "../../assets/LadyWithABaby.webp";
import "./AboutUs.css";

export default function AboutUs(): ReactElement {
  useAos();
  return (
    <div className="aboutUs">
      <div className="aboutUs__imageContainer">
        <img
          src={aboutUsImage}
          alt="A man smiling over a bowl of cereal and fruit"
          className="aboutUs__image"
        />
        <div className="aboutUs__headerImages">
          <img
            src={syrup1Image}
            alt="Bottle of Charis Premium Date Fruit Syrup"
            className="aboutUs__headerImage"
          />
          <img
            src={oats1Image}
            alt="Pack of Charis Oats Cereal Mix"
            className="aboutUs__headerImage"
          />
        </div>
      </div>
      
      <div className="aboutUs__content" style={{ width:"100%" }} >
        <div className="aboutUS__contentImageContainer">
          <img
            src={ladyWithABabyImage}
            alt="A smiling mother holding her young son"
            className="aboutUs__contentImage"
            data-aos="fade-up"
            data-aos-offset="300"
            data-aos-easing="ease-in-sine"
          />
        </div>
        <div className="aboutUs__contentContainer">
          <h1 className="aboutUs__contentTitle2">
            Who we are
          </h1>

          <div className="aboutUs__contentContent">
            We are the go-to brand for functional and wholesome foods for all family members.
          </div>
          <h2 className="aboutUs__contentTitle">
            Culture and Values
          </h2>
          <div className="aboutUs__contentContent">
            <p><strong>What makes us so unique.</strong></p>
            We are passionate about the health and well-being of our customers. We are bold in our innovative approach to food product development and processing.
            We act safely and ethically and continuously pursue excellence, effectiveness and efficiency.
          </div>
          <h2 className="aboutUs__contentTitle">
            HSE principles
          </h2>
          <div className="aboutUs__contentContent">
            <p><strong>No one gets hurt</strong></p>
          
            Food safety and quality are our number one priority. It's our foundational pillar as we are dedicated to the health and well-being of our customers.
          </div>

          <h2 className="aboutUs__contentTitle">
            Vision
          </h2>
          <div className="aboutUs__contentContent">
            To be the leading brand in functional and wholesome foods globally.
          </div>

          <h2 className="aboutUs__contentTitle">
            Mission
          </h2>
          <div className="aboutUs__contentContent">
            To produce functional and wholesome foods using locally sourced raw materials.
          </div>

          <h2 className="aboutUs__contentTitle">
            Our Strategy
          </h2>
          <div className="aboutUs__contentContent">
            Our portfolio is ever increasing to meet the nutrition demands of
            our consumers, food security and food diversification.
          </div>

          <h2 className="aboutUs__contentTitle">
            How we do business
          </h2>
          <ul className="aboutUs__contentContent">
            <li>
              Compliance to all food standards , policies and laws. As well as
              Good manufacturing practice.
            </li>
            <li>Commitment to employee safety and growth.</li>
            <li>Commitment to innovation, honesty and integrity.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

