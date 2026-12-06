import type { ReactElement } from "react";
import { useAos } from "../../aos";
import "./Contact.css";
import { Link } from "react-router-dom";

export default function Contact(): ReactElement {
  useAos();

  return (
    <div className="contact">
      <p className="contact__content" data-aos="fade-left">
        Learn more about functional and wholesome foods from Charis
      </p>
      <Link data-aos="fade-up" className="contact__button" to="/contact">
        <div className="contact__buttonIcon"></div>
        <span className="contact__buttonText">Contact Us</span>
      </Link>
    </div>
  );
}

