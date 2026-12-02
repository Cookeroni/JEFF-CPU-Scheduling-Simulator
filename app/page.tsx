"use client";

import { useState } from "react";
import { useSimulation } from "../lib/useSimulation";
import TopBar from "../components/TopBar";
import Sidebar from "../components/Sidebar";
import Dock from "../components/Dock";
import TaxiLane from "../components/TaxiLane";
import Gantt from "../components/Gantt";
import ProcessTable from "../components/ProcessTable";
import EventLog from "../components/EventLog";
import Metrics from "../components/Metrics";

const TABS = ["Gantt Chart", "Process Table", "Event Log", "Metrics"] as const;

export default function Home() {
  const sim = useSimulation();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Gantt Chart");

  return (
    <div className="flex min-h-screen flex-col">
      // UPDATED: Pass algorithm state and setter to TopBar
      <TopBar algorithm={sim.algorithm} selectAlgorithm={sim.selectAlgorithm} />
      <div className="flex flex-1 flex-col lg:flex-row">
        <Sidebar sim={sim} />
        <main className="min-w-0 flex-1 space-y-4 p-4 pb-36 lg:p-6 lg:pb-36">
          <TaxiLane
            snap={sim.snap}
            appOf={sim.appOf}
            speedMs={sim.speedMs}
            hoverPid={sim.hoverPid}
            onHover={sim.setHoverPid}
          />

          <section className="rounded-2xl border border-line bg-surface p-4">
            <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-surface2 p-1 text-sm">
              {TABS.map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 font-medium transition ${
                    tab === t ? "bg-accent text-accent-fg shadow-sm" : "text-muted hover:text-fg"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Gantt Chart" && (
              <Gantt
                segments={sim.segments}
                time={sim.time}
                appOf={sim.appOf}
                hoverPid={sim.hoverPid}
                onHover={sim.setHoverPid}
              />
            )}
            {tab === "Process Table" && <ProcessTable sim={sim} />}
            {tab === "Event Log" && <EventLog sim={sim} />}
            {tab === "Metrics" && <Metrics sim={sim} />}
          </section>
        </main>
      </div>
      <Dock sim={sim} />
    </div>
  );
}
