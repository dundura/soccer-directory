"use client";

// Redesigned hero search. Same destinations as before: no category -> /search?q=,
// a category -> /<category>?search= (the directory pages read `search`).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./icon";

const categories = [
  { label: "Everything", value: "" },
  { label: "Clubs", value: "clubs" },
  { label: "Teams", value: "teams" },
  { label: "Tryouts", value: "tryouts" },
  { label: "Camps", value: "camps" },
  { label: "Trainers", value: "trainers" },
  { label: "Tournaments", value: "tournaments" },
  { label: "Guest play", value: "guest-play" },
  { label: "Futsal", value: "futsal" },
];

export function SnHeroSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    // Club search lives on MyGuestPlayers (Neil 2026-12-24): one search, no copy here.
    if (category === "clubs") { window.location.href = `https://myguestplayers.com/clubs${q ? `?q=${encodeURIComponent(q)}` : ""}`; return; }
    if (!category) { router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search"); return; }
    router.push(`/${category}${q ? `?search=${encodeURIComponent(q)}` : ""}`);
  }

  return (
    <form className="sn-herosearch" role="search" onSubmit={submit}>
      <div className="sn-searchshell">
        <label className="sn-entry">
          <Icon name="search" size={22} />
          <span className="sn-sr">Search by club, city or state</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Club, city or state" />
        </label>
        <label className="sn-choose">
          <span className="sn-sr">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <Icon name="chevron-down" size={16} />
        </label>
        <button className="sn-btn" type="submit"><Icon name="search" size={18} /><span>Search</span></button>
      </div>
    </form>
  );
}
