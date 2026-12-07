import type { ReactElement, ReactNode } from "react";
import { Link } from "react-router-dom";
import "../About/About.css";
import "../Contact/Contact.css";
import "./ForPages.css";

type ButtonProps = Readonly<{
  to: string
  icon: ReactNode
  children: ReactNode
  outline?: boolean
  external?: boolean
  aos?: string | undefined
  label?: string | undefined
}>

export function PageButton({ to, icon, children, outline = false, external = false, aos, label }: ButtonProps): ReactElement {
  const className = outline ? "about__button forPage__button forPage__button--outline" : "about__button forPage__button";
  const inside = (
    <>
      <span className="about__buttonIconContainer forPage__buttonIcon" aria-hidden="true">{icon}</span>
      <span className="about__buttonText forPage__buttonText">{children}</span>
    </>
  );
  return external
    ? <a className={className} href={to} data-aos={aos} aria-label={label} data-bottom-cta="">{inside}</a>
    : <Link className={className} to={to} data-aos={aos} aria-label={label} data-bottom-cta="">{inside}</Link>;
}

type TopProps = Readonly<{
  label: string
  title: string
  lead: ReactNode
  photo: string
  photoPosition: string
  buttons: ReactNode
}>

export function PageTop({ label, title, lead, photo, photoPosition, buttons }: TopProps): ReactElement {
  return (
    <section className="forPage__top forPage__side">
      <div className="forPage__topText">
        <span className="forPage__label">{label}</span>
        <h1 className="forPage__title">{title}</h1>
        <p className="forPage__lead">{lead}</p>
        <div className="forPage__buttons">{buttons}</div>
      </div>
      <div className="forPage__topPhoto" data-aos="fade-up">
        <span className="forPage__ring">
          <img src={photo} alt="" className="forPage__ringImage" style={{ objectPosition: photoPosition }} />
        </span>
      </div>
    </section>
  );
}

type ClosingProps = Readonly<{
  id: string
  text: string
  to: string
  external?: boolean
  children: ReactNode
}>

export function Closing({ id, text, to, external = false, children }: ClosingProps): ReactElement {
  const inside = (
    <>
      <span className="contact__buttonIcon forPage__closingDot" aria-hidden="true"></span>
      <span className="contact__buttonText">{children}</span>
    </>
  );
  return (
    <section className="contact forPage__closing" aria-labelledby={id}>
      <h2 id={id} className="contact__content forPage__closingText">{text}</h2>
      {external
        ? <a className="contact__button forPage__closingButton" href={to} data-aos="fade-up" data-bottom-cta="">{inside}</a>
        : <Link className="contact__button forPage__closingButton" to={to} data-aos="fade-up" data-bottom-cta="">{inside}</Link>}
    </section>
  );
}
