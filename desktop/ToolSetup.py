"""DoneKwik v1.0.0 • user-scoped, verified Windows media tools."""
import hashlib
import importlib.util
import os
import platform
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path
from typing import NamedTuple

FLAGS = getattr(subprocess, 'CREATE_NO_WINDOW', 0)
TOOLS = ('yt-dlp', 'ffmpeg', 'ffprobe', 'deno')


class Package(NamedTuple):
    title: str
    tools: tuple
    url: str
    sha256: str
    size: int


# The size and SHA-256 for each specific Windows x64 release come from
# the upstream GitHub Releases API. Do not follow a floating "latest" URL.
PACKAGES = (
    Package('FFmpeg 9.1 + ffprobe', ('ffmpeg', 'ffprobe'),
            'https://github.com/GyanD/codexffmpeg/releases/download/9.1/ffmpeg-9.1-essentials_build.zip',
            'b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd', 119467219),
    Package('Deno 2.9.10', ('deno',),
            'https://github.com/denoland/deno/releases/download/v2.9.10/deno-x86_64-pc-windows-msvc.zip',
            'a450f28de01bcad49005eb4a1963883e871c19a0a1f642292882e5d079f3482d', 44231544),
    Package('yt-dlp 2026.12.12', ('yt-dlp',),
            'https://github.com/yt-dlp/yt-dlp/releases/download/2026.12.12/yt-dlp.exe',
            '4ecf269cf8d492df9a1e5c8b52658a2b531bb18cb7739045229707fa3d8c76b6', 23676803),
)


def local_dir():
    return Path(os.getenv('LOCALAPPDATA') or Path.home()/'AppData'/'Local')/'DoneKwik'/'tools'/'bin'


def can_install():
    arch = os.getenv('PROCESSOR_ARCHITEW6432') or platform.machine()
    return os.name == 'nt' and arch.lower() in ('amd64', 'x86_64')


def windows_candidates(name):
    local = local_dir().parents[2]
    yield local_dir()/(name+'.exe')
    for folder in (local/'Microsoft'/'WinGet'/'Links', Path.home()/'.deno'/'bin',
                   Path.home()/'scoop'/'shims', Path('C:/ffmpeg/bin'),
                   Path(os.getenv('ProgramFiles') or 'C:/Program Files')/'FFmpeg'/'bin'):
        yield folder/(name+'.exe')
    package = {'ffmpeg':'Gyan.FFmpeg', 'ffprobe':'Gyan.FFmpeg',
               'deno':'DenoLand.Deno', 'yt-dlp':'yt-dlp.yt-dlp'}[name]
    packages = local/'Microsoft'/'WinGet'/'Packages'
    for folder in packages.glob(package+'*'):
        yield folder/(name+'.exe')
        yield folder/'bin'/(name+'.exe')
        yield from folder.glob('*/bin/'+name+'.exe')
        yield from folder.glob('*/'+name+'.exe')


def find(name):
    if os.name == 'nt':
        for path in windows_candidates(name):
            if path and path.is_file():
                return [str(path)]
        # Search only absolute PATH entries, never the open job's folder.
        for folder in os.get_exec_path():
            path = Path(folder.strip('"'))/(name+'.exe')
            if path.is_absolute() and path.is_file():
                return [str(path)]
    elif exe := shutil.which(name):
        return [os.path.abspath(exe)]
    if name == 'yt-dlp' and importlib.util.find_spec('yt_dlp'):
        return [sys.executable, '-m', 'yt_dlp']
    return None


def discover():
    return {name:find(name) for name in TOOLS}


def version(name, command):
    flag = '-version' if name in ('ffmpeg', 'ffprobe') else '--version'
    result = subprocess.run([*command, flag], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, creationflags=FLAGS, timeout=30,
                            encoding='utf-8', errors='replace', check=True)
    first = result.stdout.splitlines()[0] if result.stdout.strip() else ''
    if not first or (name != 'yt-dlp' and name not in first.lower()):
        raise ValueError(name+' did not report a version')
    return first[:90]


def inspect_tools(log):
    found = discover()
    needed = set()
    for name, command in found.items():
        if command:
            try:
                value = version(name, command)
                log(name+'   '+value)
                if name == 'deno' and value.split()[1].split('.')[0] == '1':
                    needed.add(name)
                if name == 'yt-dlp' and (value[:10] < '2026.12.12' or
                        (len(command)>1 and not importlib.util.find_spec('yt_dlp_ejs'))):
                    needed.add(name)
                continue
            except (OSError, ValueError, IndexError, subprocess.SubprocessError):
                log(name+' could not start.')
        else:
            log(name+'   missing')
        needed.add(name)
    return [p for p in PACKAGES if needed.intersection(p.tools)]


class SecureRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith('https://'):
            raise ValueError('Insecure tool download refused.')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def receive(package, target, log, check):
    request = urllib.request.Request(package.url, headers={'User-Agent':'DoneKwik/1.0.0', 'Accept-Encoding':'identity'})
    digest = hashlib.sha256()
    count, last = 0, -1
    with urllib.request.build_opener(SecureRedirect()).open(request, timeout=30) as response, target.open('xb') as output:
        if response.status != 200:
            raise ValueError('Incomplete package response')
        while True:
            check()
            block = response.read(1024*1024)
            if not block:
                break
            count += len(block)
            if count > package.size:
                raise ValueError('Larger than expected. Installation stopped.')
            digest.update(block)
            output.write(block)
            step = count*10//package.size
            if step > last:
                last = step
                log(f'{package.title}   {count*100//package.size}%')
    if count != package.size or digest.hexdigest() != package.sha256:
        raise ValueError('Package verification failed. Nothing from this download was installed.')


def install(package, log, check):
    check()
    root = local_dir()
    root.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='stage-', dir=root.parent) as folder:
        stage = Path(folder)
        payload = stage/'payload'
        log('Downloading '+package.title+' from GitHub Releases…')
        receive(package, payload, log, check)
        check()
        if package.url.endswith('.zip'):
            with zipfile.ZipFile(payload) as archive:
                for name in package.tools:
                    filename = name+'.exe'
                    matches = [p for p in archive.infolist() if p.filename.split('/')[-1] == filename]
                    if len(matches) != 1:
                        raise ValueError('Unexpected release contents. Missing or duplicate '+filename)
                    with archive.open(matches[0]) as src, (stage/filename).open('xb') as out:
                        while block := src.read(1024*1024):
                            check()
                            out.write(block)
        else:
            payload.rename(stage/(package.tools[0]+'.exe'))
        for name in package.tools:
            check()
            value = version(name, [str(stage/(name+'.exe'))])
            log('Checked   '+value)
        check()
        for name in package.tools:
            os.replace(stage/(name+'.exe'), root/(name+'.exe'))
        log('Installed   '+package.title)


def repair(packages, log, check):
    if not can_install():
        raise RuntimeError('Automatic setup requires Windows x64. Follow README.md for manual setup.')
    failed = []
    for package in packages:
        check()
        try:
            install(package, log, check)
        except InterruptedError:
            raise
        except Exception as exc:
            failed.append(package.title)
            log(package.title+' failed   '+str(exc)[:180])
            log('Manual download   '+package.url)
    return failed
