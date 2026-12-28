"""Windows x64 smoke test for the real packages, Tk flow and a local download."""
import os
import sys
import tempfile
import subprocess
import time
from pathlib import Path
from unittest.mock import patch
import tkinter as tk
from tkinter import ttk, messagebox

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'desktop'))
import DoneKwik as app
import ToolSetup as setup


def widgets(parent):
    for child in parent.winfo_children():
        yield child
        yield from widgets(child)


def exercise_ui(window):
    deadline=time.monotonic()+300
    controls=list(widgets(window))
    assert any(isinstance(c,ttk.Button) and c.cget('text')=='Repair tools' for c in controls)
    try:
        while time.monotonic()<deadline:
            window.update()
            messages=' '.join(str(c.cget('text')) for c in controls if isinstance(c,ttk.Label))
            if 'All four tools are ready' in messages:
                print('PASS Windows setup and Tk status',flush=True)
                return
            if 'attention' in messages or 'cancelled' in messages.lower():
                break
            time.sleep(.1)
        for c in controls:
            if isinstance(c,tk.Text):
                print(c.get('1.0','end'),flush=True)
        raise AssertionError(messages)
    finally:
        window.destroy()


if __name__=='__main__':
    assert setup.can_install()
    with tempfile.TemporaryDirectory(prefix='DoneKwik test ') as folder:
        # Isolate the app from preinstalled runner tools and any user packages.
        dest=Path(folder)/'DoneKwik'/'tools'/'bin'
        with patch.object(setup,'local_dir',return_value=dest):
            setup.install(setup.PACKAGES[2],print,lambda:None)
            find=setup.find
            def only_test_tools(name):
                return find(name) if (dest/(name+'.exe')).exists() else None
            def approve(title,prompt,**kwargs):
                print(prompt,flush=True)
                return 'FFmpeg' in prompt and 'Deno' in prompt and 'yt-dlp' not in prompt
            with patch.object(setup,'find',side_effect=only_test_tools),patch.object(tk.Tk,'mainloop',exercise_ui),\
                 patch.object(messagebox,'askyesno',side_effect=approve),patch.object(sys,'argv',['DoneKwik.py','--setup']):
                app.main()
            assert not setup.inspect_tools(print)
            for command in setup.discover().values():
                assert Path(command[0]).parent==dest
            env=dict(os.environ,LOCALAPPDATA=folder,PATH=str(dest)+os.pathsep+os.environ['PATH'])
            subprocess.run([sys.executable,'tests/desktop.py'],cwd=root,env=env,check=True,timeout=300)
