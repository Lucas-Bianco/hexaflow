// Meet the Team: the ONLY file Lucas edits to fill the page. Built from team.json (exact v2 names and roles).
// Lucas, 2026-12-03: no "own words" sections (no time). Each person shows photo, role, LinkedIn and email.
//   photo      path under /assets/images/team/, e.g. "/images/team/aidan.jpg" (the person's own choice of photo)
//   photoAlt   one plain sentence describing the photo, for screen readers
//   linkedin   their LinkedIn profile URL (https only), e.g. "https://www.linkedin.com/in/name"
//   email      contact email for personal inquiries, e.g. "name@example.com"
//   website    optional personal website (https only)
//              Anything left null is simply not shown.
//   groupPos   where they stand in the group photo team-fdr.jpg, as { x: 0-100, y: 0-100 } percent of the
//              photo width and height (their face). Leave null until you are sure: the tappable hotspots stay
//              disabled until every position is filled in, so nobody is mislabelled.
const { team } = require("./team.json");

const contact = {
  aidan: { linkedin: "https://www.linkedin.com/in/aidan-forrester-2215983b5", email: "aidanaforrester@gmail.com", website: null, photo: "/assets/images/team/aidan.jpg" }, // Lucas couldn't find his LinkedIn; he may have a personal website
  nate: { linkedin: "https://www.linkedin.com/in/nathanael-hatami-ab067b439/", email: "nathanaelhatami@gmail.com", photo: "/assets/images/team/nate.jpg" },
  sabrina: { linkedin: "https://www.linkedin.com/in/sabrina-gaul-56b5b63b9/", email: "sabrinajgaul@gmail.com", photo: "/assets/images/team/sabrina.jpg" },
  maddie: { linkedin: "https://www.linkedin.com/in/madison-gouck-0763a1378/", email: "madisongouck@gmail.com", photo: "/assets/images/team/maddie.jpg" },
  lucas: { linkedin: "https://www.linkedin.com/in/lucas-j-bianco/", email: "lucasbian8282@gmail.com", website: "https://lucasbianco.com", photo: "/assets/images/team/lucas.jpg" },
};

module.exports = team.map((m) => {
  const id = m.name.toLowerCase();
  return {
    id,
    name: m.name,
    role: m.role,
    photo: contact[id]?.photo ?? null,
    photoAlt: contact[id]?.photo ? `Headshot of ${m.name}` : null,
    linkedin: contact[id]?.linkedin ?? null,
    email: contact[id]?.email ?? null,
    website: contact[id]?.website ?? null,
    groupPos: null,
  };
});
