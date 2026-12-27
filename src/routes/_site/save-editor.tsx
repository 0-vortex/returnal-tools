import { createFileRoute } from '@tanstack/react-router'
import { EXPERIMENTS, statusOf } from '~/content/experiments'
import { bytes, when } from '~/lib/format'
import { seo } from '~/lib/seo'
import { WorkspaceProvider, useWorkspace } from '~/lib/workspace'
import { Backup } from '~/components/Backup'
import { Experiments, useCustomExperiments, useExperimentLog } from '~/components/Experiments'
import { Facts } from '~/components/Facts'
import { LayoutSelector } from '~/components/LayoutSelector'
import { Guard } from '~/components/Guard'
import { Reference } from '~/components/Reference'
import { SaveEditor } from '~/components/SaveEditor'
import { SaveSource } from '~/components/SaveSource'
import { ShareSave } from '~/components/ShareSave'
import { SiteBar } from '~/components/SiteBar'
import { Snapshots } from '~/components/Snapshots'
import { TestRecord } from '~/components/TestRecord'
import card from '~/press/card-save.jpg'

export const Route = createFileRoute('/_site/save-editor')({
  component: SaveEditorPage,
  head: () =>
    seo({
      path: 'save-editor/',
      title: 'Returnal save editor',
      description: 'Open a Returnal PC save in your browser, change any field, compare versions and download the result. The save never leaves your computer.',
      card,
      cardAlt: "Selene's crashed ship in the forest, under the Returnal logo and the words Save editor",
    }),
})

function Kpis() {
  const w = useWorkspace()
  const [log] = useExperimentLog()
  const [custom] = useCustomExperiments()
  const ids = [...EXPERIMENTS.map((x) => x.id), ...custom.map((c) => c.id)]
  const worked = ids.filter((id) => statusOf(id, log[id]) === 'worked').length
  const tested = ids.filter((id) => statusOf(id, log[id]) !== 'untested').length
  return (
    <div className="kpis" aria-live="polite">
      <div className="kpi">
        <b>{w.profile ? bytes(w.profile.bytes.length) : 'Not loaded'}</b>
        <span>{w.profile ? `SaveProfile.sav, ${w.profile.roundTrip ? 'rewrites byte for byte' : 'does not rewrite exactly'}` : 'your save'}</span>
      </div>
      <div className="kpi">
        <b>{w.baseline ? when(w.baseline.at) : 'Not set'}</b>
        <span>baseline</span>
      </div>
      <div className="kpi">
        <b>
          {worked}/{ids.length}
        </b>
        <span>confirmed in game ({tested} tested)</span>
      </div>
      <div className="kpi">
        <b>{w.snapshots.length}</b>
        <span>versions in history</span>
      </div>
    </div>
  )
}

function SaveEditorPage() {
  return (
    <WorkspaceProvider>
      <SiteBar here="save" />
      <main tabIndex={-1}>
        <div className="band hero">
          <div className="wrap">
            <div className="top">
              <div>
                <h1>Save editor</h1>
                <p className="lede">
                  Upload your save, edit it, download the result. Everything runs in this browser, and each change can be proven in game one at
                  a time. The PC build is the proving ground for a full-unlock save with the pre-order suit on PS5.
                </p>
              </div>
              <Kpis />
            </div>
          </div>
        </div>

        <nav className="secnav scroll" aria-label="Sections">
          <a href="#save">Your save</a>
          <a href="#share">Share</a>
          <a href="#edit">Browse and edit</a>
          <a href="#layout">Layout</a>
          <a href="#experiments">Experiments</a>
          <a href="#record">Record</a>
          <a href="#history">History</a>
          <a href="#reference">Reference save</a>
          <a href="#facts">Facts</a>
        </nav>

        <Guard name="Your save">
          <SaveSource />
        </Guard>
        <Guard name="Share">
          <ShareSave />
        </Guard>
        <Guard name="Browse and edit">
          <SaveEditor />
        </Guard>
        <Guard name="Layout">
          <LayoutSelector />
        </Guard>
        <Guard name="Experiments">
          <Experiments />
        </Guard>
        <Guard name="Record">
          <TestRecord />
        </Guard>
        <Guard name="History">
          <Snapshots />
          <div className="wrap">
            <Backup />
          </div>
        </Guard>
        <Guard name="Reference save">
          <Reference />
        </Guard>
        <Facts />
      </main>

      <footer className="band foot">
        <div className="wrap">
          <p>Saves, snapshots and results stay in this browser: no save data is ever uploaded.</p>
          <p>Made by fans, not affiliated with Housemarque or Sony Interactive Entertainment. Logo and pictures are theirs, from the Returnal press kit.</p>
        </div>
      </footer>
    </WorkspaceProvider>
  )
}
