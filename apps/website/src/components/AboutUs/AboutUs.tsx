import type { ReactElement } from "react";
import { useAos } from "../../aos";
import aboutUsImage from "../../assets/AboutUs.png";
import syrup1Image from "../../assets/Syrup1.png";
import oats1Image from "../../assets/Oats1.png";
import ladyWithABabyImage from "../../assets/LadyWithABaby.png";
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
          <div className="aboutUs__contentTitle2" data-aos="fade-right">
            Who we are
          </div>

          <div className="aboutUs__contentContent" data-aos="fade-right">
            We are the go-to brand for functional and wholesome foods for all family members.
          </div>
          <div className="aboutUs__contentTitle" data-aos="fade-right">
            Culture and Values
          </div>
          <div className="aboutUs__contentContent" data-aos="fade-right">
            <li><b>What makes us so unique.</b></li>
            We are passionate about the health and well-being of our customers. We are bold in our innovative approach to food product development and processing.
            We act safely and ethically and continuously pursue excellence, effectiveness and efficiency.
          </div>
          <div className="aboutUs__contentTitle" data-aos="fade-right">
            HSE principles
          </div>
          <div className="aboutUs__contentContent" data-aos="fade-right">
            <li><b>No one gets hurt</b></li>
          
            Food safety and quality are our number one priority. It's our foundational pillar as we are dedicated to the health and well-being of our customers.
          </div>

          <div className="aboutUs__contentTitle" data-aos="fade-right">
            Vision
          </div>
          <div className="aboutUs__contentContent" data-aos="fade-right">
            To be the leading brand in functional and wholesome foods globally.
          </div>

          <div
            className="aboutUs__contentTitle" data-aos="fade-right"
          >
            Mission
          </div>
          <div className="aboutUs__contentContent" data-aos="fade-right">
            To produce functional and wholesome foods using locally sourced raw materials.
          </div>

          <div
            className="aboutUs__contentTitle" data-aos="fade-right"
          >
            Our Strategy
          </div>
          <div className="aboutUs__contentContent" data-aos="fade-right">
            Our portfolio is ever increasing to meet the nutrition demands of
            our consumers, food security and food diversification.
          </div>

          <div
            className="aboutUs__contentTitle" data-aos="fade-right"
          >
            How we do business
          </div>
          <div className="aboutUs__contentContent" data-aos="fade-right">
            
            <li>
              Compliance to all food standards , policies and laws. As well as
              Good manufacturing practice.
            </li>
            <li>Commitment to employee safety and growth.</li>
            <li>Commitment to innovation, honesty and integrity.</li>
          </div>
        </div>
      </div>
    </div>
  );
}

