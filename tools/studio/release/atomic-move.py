"""Use Linux atomic rename flags without a filesystem copy fallback."""

from ctypes import CDLL, c_int, c_char_p, c_uint, get_errno
from os import fstat, O_CLOEXEC, O_DIRECTORY, O_NOFOLLOW, O_RDONLY, close, fsencode, open
from pathlib import PurePosixPath
from subprocess import check_output
from sys import argv, exit


def open_parent(path):
    parts = PurePosixPath(path).parts
    if len(parts) < 2 or parts[0] != "/" or ".." in parts:
        raise ValueError("A canonical absolute file path is required")
    flags = O_RDONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC
    parent = open("/", flags)
    try:
        for part in parts[1:-1]:
            child = open(part, flags, dir_fd=parent)
            close(parent)
            parent = child
        return parent, parts[-1]
    except BaseException:
        close(parent)
        raise


def main():
    flags = {"new": 1, "exchange": 2}
    _, kind, source, target, root, branch, head = argv
    fstat(3)  # Keep Studio's inherited flock description open through the operation.

    def git(*args):
        return check_output(("git", "-C", root, *args), text=True).removesuffix("\n")
    rename = CDLL(None, use_errno=True).renameat2
    rename.argtypes = (c_int, c_char_p, c_int, c_char_p, c_uint)
    rename.restype = c_int
    source_fd, source_name = open_parent(source)
    try:
        target_fd, target_name = open_parent(target)
        try:
            if git("branch", "--show-current") != branch or git("rev-parse", "HEAD") != head:
                exit(74)
            if rename(source_fd, fsencode(source_name), target_fd, fsencode(target_name), flags[kind]):
                exit(get_errno())
        finally:
            close(target_fd)
    finally:
        close(source_fd)


if __name__ == "__main__":
    main()
