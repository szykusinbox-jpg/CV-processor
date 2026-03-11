interface Experience {
  role: string;
  company: string;
  date: string;
  bullets: string[];
}

interface CVData {
  name: string;
  title: string;
  city: string;
  phone: string;
  bio: string;
  experience: Experience[];
  skills: string[];
}

export default function CVTemplate({ data }: { data: CVData }) {
  if (!data) return null;

  return (
    <div className="cv-document">
      {/* HEADER: Contact Info */}
      <header className="cv-header">
        <h1 className="cv-name">{data.name}</h1>
        <h2 className="cv-title">{data.title}</h2>
        <div className="cv-contact">
          <span>{data.city}</span>
          <span>•</span>
          <span>{data.phone}</span>
        </div>
      </header>

      {/* BIO: Professional Silhouette */}
      {data.bio && (
        <section className="cv-bio">
          {data.bio}
        </section>
      )}

      {/* EXPERIENCE */}
      {data.experience && data.experience.length > 0 && (
        <section className="cv-section">
          <h3 className="cv-section-title">Experience</h3>
          {data.experience.map((exp, idx) => (
            <div key={idx} className="cv-experience-item">
              <div className="cv-experience-header">
                <div>
                  <span className="cv-role">{exp.role}</span>
                  <span style={{ margin: "0 0.5rem" }}>|</span>
                  <span className="cv-company">{exp.company}</span>
                </div>
                <span className="cv-date">{exp.date}</span>
              </div>
              {exp.bullets && exp.bullets.length > 0 && (
                <ul className="cv-bullets">
                  {exp.bullets.map((bullet, bIdx) => (
                    <li key={bIdx}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* SKILLS */}
      {data.skills && data.skills.length > 0 && (
        <section className="cv-section">
          <h3 className="cv-section-title">Skills</h3>
          <div className="cv-skills">
            {data.skills.map((skill, idx) => (
               <span key={idx} className="cv-skill-badge">{skill}</span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
