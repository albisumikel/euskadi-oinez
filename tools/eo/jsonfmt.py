"""Readable JSON for hand-edited data files: objects one key per line, short arrays on one line,
long arrays (tracks) one element per line."""
import json


def _scalar(v):
    return not isinstance(v, (dict, list))


def dumps(v, ind=0):
    pad, pad1 = ' ' * ind, ' ' * (ind + 1)
    if isinstance(v, dict):
        if not v:
            return '{}'
        if all(_scalar(x) for x in v.values()) and len(json.dumps(v, ensure_ascii=False)) < 90:
            return json.dumps(v, ensure_ascii=False, separators=(', ', ': '))
        return '{\n' + ',\n'.join(f'{pad1}{json.dumps(k, ensure_ascii=False)}: {dumps(x, ind + 1)}' for k, x in v.items()) + f'\n{pad}}}'
    if isinstance(v, list):
        if not v:
            return '[]'
        flat = json.dumps(v, ensure_ascii=False, separators=(',', ':'))
        if len(flat) < 90 and all(_scalar(x) or (isinstance(x, list) and all(_scalar(y) for y in x)) for x in v):
            return flat
        if all(isinstance(x, list) and all(_scalar(y) for y in x) for x in v):
            return '[\n' + ',\n'.join(pad1 + json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in v) + f'\n{pad}]'
        return '[\n' + ',\n'.join(pad1 + dumps(x, ind + 1) for x in v) + f'\n{pad}]'
    return json.dumps(v, ensure_ascii=False)


def write(path, v):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(dumps(v) + '\n')
