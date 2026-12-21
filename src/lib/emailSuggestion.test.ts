import { describe, expect, it } from "@jest/globals";
import { suggestEmail } from "./emailSuggestion";

describe("suggestie bij een typfout in het e-mailadres", () => {
  it.each([
    // Typfouten die echt in het klantenbestand stonden.
    ["jan@gmail.con", "jan@gmail.com"],
    ["jan@gmail.co", "jan@gmail.com"],
    ["jan@gmail.comf", "jan@gmail.com"],
    ["jan@gmai.com", "jan@gmail.com"],
    ["jan@gmaill.com", "jan@gmail.com"],
    ["jan@gamail.com", "jan@gmail.com"],
    ["jan@gmail.nl", "jan@gmail.com"],
    ["jan@gmail", "jan@gmail.com"],
    ["jan@hotmail.con", "jan@hotmail.com"],
    ["jan@hormail.com", "jan@hotmail.com"],
    ["jan@hotnail.com", "jan@hotmail.com"],
    ["jan@hitmail.nl", "jan@hotmail.nl"],
    ["jan@icoud.com", "jan@icloud.com"],
    ["jan@icloud.clm", "jan@icloud.com"],
    ["jan@outloo.com", "jan@outlook.com"],
    ["jan@outlook.vom", "jan@outlook.com"],
    ["jan@live.bl", "jan@live.nl"],
    ["jan@lice.nl", "jan@live.nl"],
    ["jan@ziggo.np", "jan@ziggo.nl"],
    ["jan@yanoo.com", "jan@yahoo.com"],
  ])("%s → %s", (typed, expected) => {
    expect(suggestEmail(typed)).toBe(expected);
  });

  it("behoudt het deel vóór de @ zoals de klant het typte", () => {
    expect(suggestEmail("Jan.de.Vries@Gmail.con")).toBe("Jan.de.Vries@gmail.com");
  });

  it("verbetert .con en dergelijke ook bij een eigen domein", () => {
    expect(suggestEmail("info@bakkerijdevries.con")).toBe("info@bakkerijdevries.com");
  });

  it.each([
    "jan@gmail.com",
    "jan@hotmail.nl",
    "jan@live.nl",
    "jan@mail.com",
    "jan@live.be",
    "jan@outlook.be",
    "jan@gmx.de",
    "jan@wp.pl",
    "jan@bakkerijdevries.nl",
    "jan@home.nl",
    "jan@me.com",
  ])("geen suggestie bij een gewoon adres: %s", (typed) => {
    expect(suggestEmail(typed)).toBeNull();
  });

  it("geen suggestie zolang het adres nog niet af is", () => {
    expect(suggestEmail("")).toBeNull();
    expect(suggestEmail("jan")).toBeNull();
    expect(suggestEmail("jan@")).toBeNull();
    expect(suggestEmail("jan@g")).toBeNull();
    expect(suggestEmail("@gmail.con")).toBeNull();
  });
});
