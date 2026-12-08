"use client";

import { useState } from "react";
import Link from "next/link";
import { FolderOpen, Pencil, Plus } from "lucide-react";
import { createProject, deleteProject, renameProject } from "@/lib/actions";
import { ActionForm, DeleteButton, Dialog, Field } from "./forms";

export default function ProjectList({ projects }) {
  const [editing, setEditing] = useState(null);
  const close = () => setEditing(null);
  // A project deleted a moment ago can't still be open.
  const current = editing && (!editing.id || projects.some((project) => project.id === editing.id)) ? editing : null;
  const add = <button className="btn-main" onClick={() => setEditing({})}><Plus size={18} aria-hidden /> Add project</button>;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl sm:text-3xl">Projects</h1>{projects.length > 0 && add}</div>
      {projects.length === 0 ? (
        <div className="card py-12 text-center"><h2 className="mb-1 text-lg">Group your drafts</h2><p className="mb-5 text-soft">A project keeps everything for one campaign or client together.</p>{add}</div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <li key={project.id} className="card flex items-start justify-between gap-3">
              <Link href={`/app/library?project=${project.id}`} className="min-w-0 flex-1">
                <FolderOpen className="mb-2 text-brand-700" aria-hidden />
                <h2 className="break-words text-lg">{project.name}</h2>
                <p className="text-soft">{project.count} {project.count === 1 ? "draft" : "drafts"}</p>
              </Link>
              <button className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-brand-50" aria-label={`Change ${project.name}`} onClick={() => setEditing(project)}><Pencil size={17} aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      {current && (
        <Dialog title={current.id ? "Change project" : "Add project"} onClose={close}>
          <ActionForm action={current.id ? renameProject.bind(null, current.id) : createProject} submit="Save" onDone={close} extra={current.id && <DeleteButton action={deleteProject.bind(null, current.id)} />}>
            <Field name="name" label="Name" maxLength={60} defaultValue={current.name} />
          </ActionForm>
        </Dialog>
      )}
    </>
  );
}
