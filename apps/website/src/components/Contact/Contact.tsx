import type { ReactElement } from "react";
import { useAos } from "../../aos";
import "./Contact.css";
import { useNavigate } from "react-router-dom";

export default function Contact(): ReactElement {
  const navigate = useNavigate();
  useAos();

  return (
    <div className="contact">
      <p className="contact__content" data-aos="fade-left">
        Learn more about functional and wholesome foods from Charis
      </p>
      <div data-aos="fade-up" className="contact__button" onClick={() => { void navigate("/contact") }}>
        <div className="contact__buttonIcon"></div>
        <span className="contact__buttonText">Contact Us</span>
      </div>
    </div>
  );
}

