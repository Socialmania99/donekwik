"""Offline tests for recovery after installing only yt-dlp."""
import hashlib
import io
import os
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'desktop'))
import ToolSetup as t


class Response(io.BytesIO):
    status = 200


class Recovery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        env = patch.dict(os.environ, {'LOCALAPPDATA': tmp.name})
        env.start()
        self.addCleanup(env.stop)
        self.log=[]
        data = io.BytesIO()
        with zipfile.ZipFile(data,'w') as z:
            z.writestr('release/bin/ffmpeg.exe',b'ffmpeg fixture')
            z.writestr('release/bin/ffprobe.exe',b'ffprobe fixture')
            z.writestr('../../not-a-tool',b'no')
            z.writestr('ffplay.exe',b'no')
        self.data = data.getvalue()
        self.pkg = t.PACKAGES[0]._replace(sha256=hashlib.sha256(self.data).hexdigest(),size=len(self.data))
        self.root = t.local_dir()
        self.open = patch('urllib.request.build_opener')
        mock = self.open.start()
        self.addCleanup(self.open.stop)
        mock.return_value.open.side_effect=lambda *a,**k: Response(self.data)

    def install(self, check=lambda:None):
        t.install(self.pkg,self.log.append,check)

    def test_pair_ready_in_user_scope(self):
        with patch.object(t,'version',side_effect=lambda name,cmd: Path(cmd[0]).read_text()):
            self.install()
        self.assertEqual({x.name for x in self.root.iterdir()},{'ffmpeg.exe','ffprobe.exe'})
        self.assertFalse((self.root.parent.parent/'not-a-tool').exists())
        self.assertEqual(next(t.windows_candidates('ffmpeg')),self.root/'ffmpeg.exe')

    def test_invalid_hash_never_executed(self):
        self.data = bytes([self.data[0]^1])+self.data[1:]
        with patch.object(t,'version') as verify, self.assertRaisesRegex(ValueError,'verification'):
            self.install()
        verify.assert_not_called()
        self.assertEqual(list(self.root.iterdir()),[])

    def test_cancelled_download_is_removed(self):
        def cancel():
            if self.log:raise InterruptedError()
        with self.assertRaises(InterruptedError):self.install(cancel)
        self.assertEqual(list(self.root.parent.iterdir()),[self.root])

    def test_broken_executable_keeps_existing_copy(self):
        self.root.mkdir(parents=True)
        old=self.root/'ffmpeg.exe'
        old.write_bytes(b'previous')
        with patch.object(t,'version',side_effect=['ok',OSError('blocked')]),self.assertRaises(OSError):
            self.install()
        self.assertEqual(old.read_bytes(),b'previous')
        self.assertFalse((self.root/'ffprobe.exe').exists())

    def test_partial_install_continues(self):
        with patch.object(t,'can_install',return_value=True),patch.object(t,'install',side_effect=[OSError('failed'),None,None]) as run:
            failed=t.repair(t.PACKAGES,self.log.append,lambda:None)
        self.assertEqual(failed,[t.PACKAGES[0].title])
        self.assertEqual(run.call_count,3)

    def test_winget_nested_without_path(self):
        ff=Path(os.environ['LOCALAPPDATA'])/'Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_example/ffmpeg-9.1-essentials_build/bin/ffprobe.exe'
        ff.parent.mkdir(parents=True)
        ff.touch()
        self.assertIn(ff,list(t.windows_candidates('ffprobe')))

    def test_user_scenario(self):
        commands={n:None for n in t.TOOLS}
        commands['yt-dlp']=['yt-dlp.exe']
        with patch.object(t,'discover',return_value=commands),patch.object(t,'version',return_value='2026.12.12'):
            self.assertEqual(t.inspect_tools(self.log.append),list(t.PACKAGES[:2]))


if __name__=='__main__':unittest.main(verbosity=2)
