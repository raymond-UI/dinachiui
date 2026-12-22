"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { PasswordConfirm } from "@/components/ui/password-confirm";

export function DefaultPasswordConfirmExample() {
  return (
    <form className="w-full max-w-sm space-y-4" onSubmit={(event) => event.preventDefault()}>
      <PasswordConfirm name="password" confirmName="password-confirm" required />
      <Button type="submit" className="w-full">
        Set password
      </Button>
    </form>
  );
}

export function ControlledPasswordConfirmExample() {
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const ready = password !== "" && password === confirm;
  return (
    <div className="w-full max-w-sm space-y-4">
      <PasswordConfirm
        value={password}
        onValueChange={setPassword}
        confirmValue={confirm}
        onConfirmValueChange={setConfirm}
        label="New passphrase"
        confirmLabel="Repeat passphrase"
        revealLabel="Show passphrases"
        mismatchMessage="The passphrases differ"
      />
      <Button className="w-full" disabled={!ready}>
        Save
      </Button>
    </div>
  );
}
