"""Retarget Mixamo FBX animations onto the AFTERLIFE MakeHuman rig.

Used by build_characters.py when MIXAMO_DIR is set. Each Mixamo clip (65-bone
"mixamorig:" skeleton, T-pose rest, 30 fps) is copied onto our rig:

1. Calibrate once per bone pair: a rotation C that turns our bone's rest frame onto the
   Mixamo bone's rest frame (this absorbs the T-pose vs A-pose difference and different
   bone rolls).
2. Each frame: the Mixamo bone's world rotation change from its rest, applied on top of
   C and our rest, gives the world rotation our bone should have. That is converted to
   a local pose rotation down the hierarchy. Bones with no Mixamo partner (twist bones,
   extra spine and neck segments, pelvis, metacarpals) keep their rest pose.
3. The hips position is scaled by the leg-length ratio. For travelling clips (walk, run)
   the forward drift is removed, so the game moves the character and the clip stays in
   place. Side-to-side sway and the vertical bob are kept.

The Mixamo files are not stored in the repository (Adobe's terms allow using them in a
game, not redistributing the raw files); keep them outside the repo and point MIXAMO_DIR
at them.
"""
import os

import bpy
from mathutils import Matrix, Vector

MX = 'mixamorig:'


def _pairs():
    """(target bone, source bone, target end joint, source end joint, secondary axis)
    End joints give each bone's direction; None means use our bone's tail."""
    P = [
        ('root', 'Hips', 'spine01', 'Spine2', 'x'),
        ('spine04', 'Spine', 'spine02', 'Spine1', 'x'),
        ('spine02', 'Spine1', 'spine01', 'Spine2', 'x'),
        ('spine01', 'Spine2', 'neck01', 'Neck', 'x'),
        ('neck01', 'Neck', 'head', 'Head', 'x'),
        ('head', 'Head', None, 'HeadTop_End', 'x'),
    ]
    for s, S in (('L', 'Left'), ('R', 'Right')):
        P += [
            (f'clavicle.{s}', f'{S}Shoulder', f'upperarm01.{s}', f'{S}Arm', 'fwd'),
            (f'upperarm01.{s}', f'{S}Arm', f'lowerarm01.{s}', f'{S}ForeArm', 'fwd'),
            (f'lowerarm01.{s}', f'{S}ForeArm', f'wrist.{s}', f'{S}Hand', 'fwd'),
            (f'wrist.{s}', f'{S}Hand', f'finger3-1.{s}', f'{S}HandMiddle1', 'fwd'),
            (f'upperleg01.{s}', f'{S}UpLeg', f'lowerleg01.{s}', f'{S}Leg', 'fwd'),
            (f'lowerleg01.{s}', f'{S}Leg', f'foot.{s}', f'{S}Foot', 'fwd'),
            (f'foot.{s}', f'{S}Foot', None, f'{S}ToeBase', 'x'),
        ]
        for n, F in enumerate(('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'), start=1):
            for k in (1, 2, 3):
                end = f'finger{n}-{k + 1}.{s}' if k < 3 else None
                P.append((f'finger{n}-{k}.{s}', f'{S}Hand{F}{k}', end, f'{S}Hand{F}{k + 1}', None))
    return P


def _frame(primary, axis):
    """Orthonormal frame with Y along the bone; the secondary axis fixes the twist."""
    y = primary.normalized()
    ref = Vector((1, 0, 0)) if axis == 'x' else Vector((0, -1, 0))
    if abs(y.dot(ref)) > .95:  # nearly parallel: fall back to the other axis
        ref = Vector((0, -1, 0)) if axis == 'x' else Vector((1, 0, 0))
    z = ref.cross(y).normalized()
    x = y.cross(z).normalized()
    return Matrix((x, y, z)).transposed()


def _topo(arm):
    out = []

    def walk(b):
        out.append(b.name)
        for c in b.children:
            walk(c)
    for b in arm.data.bones:
        if b.parent is None:
            walk(b)
    return out


def import_clip(path):
    before = set(bpy.data.objects)
    acts_before = set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=path, automatic_bone_orientation=False)
    new = [o for o in bpy.data.objects if o not in before]
    src = next(o for o in new if o.type == 'ARMATURE')
    act = src.animation_data.action
    new_acts = [a for a in bpy.data.actions if a not in acts_before]
    return src, act, new, new_acts


def cleanup(objs, acts):
    for o in objs:
        data = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if data is not None and data.users == 0:
            if isinstance(data, bpy.types.Mesh):
                bpy.data.meshes.remove(data)
            elif isinstance(data, bpy.types.Armature):
                bpy.data.armatures.remove(data)
    for a in acts:  # the imported Mixamo actions: never exported
        bpy.data.actions.remove(a)


def retarget(arm, path, new_action, name, travel=False, trim_last=False):
    """Bake the Mixamo clip at `path` onto `arm` as action `name`. Returns (action, info)."""
    scene = bpy.context.scene
    src, sact, objs, acts = import_clip(path)
    f0, f1 = (int(round(x)) for x in sact.frame_range)
    if trim_last:
        f1 -= 1  # loops: Mixamo repeats the first pose as the last frame
    ow = src.matrix_world.to_3x3().normalized()
    sp = src.pose.bones
    sb = src.data.bones

    pairs = [p for p in _pairs() if p[0] in arm.data.bones and MX + p[1] in sb]
    tb = arm.data.bones
    rest_t = {b.name: b.matrix_local.to_3x3().normalized() for b in tb}

    def t_joint(n, b):
        return tb[n].head_local if n else tb[b].tail_local

    def s_rest_head(n):
        return src.matrix_world @ sb[MX + n].head_local

    # calibration at rest
    s_rest_rot = {}
    calib = {}
    for tname, sname, tend, send, ax in pairs:
        sb_ = sb[MX + sname]
        s_rest_rot[sname] = ow @ sb_.matrix_local.to_3x3().normalized()
        send_pos = s_rest_head(send) if MX + send in sb else src.matrix_world @ sb_.tail_local
        s_dir = send_pos - s_rest_head(sname)
        t_dir = t_joint(tend, tname) - tb[tname].head_local
        if ax is None:
            C = t_dir.rotation_difference(s_dir).to_matrix()
        else:
            C = _frame(s_dir, ax) @ _frame(t_dir, ax).inverted()
        calib[tname] = (sname, C)

    # hips scale: our hip height over Mixamo's
    s_hip_rest = s_rest_head('Hips')
    s_foot = min(s_rest_head('LeftFoot').z, s_rest_head('RightFoot').z)
    t_foot = min(tb['foot.L'].head_local.z, tb['foot.R'].head_local.z)
    t_hip_rest = tb['root'].head_local
    k = (t_hip_rest.z - t_foot) / max(1e-4, s_hip_rest.z - s_foot)

    # hips path over the whole clip (the last frame closes the loop), for removing drift
    full = f1 + (1 if trim_last else 0)
    hips = []
    for f in range(f0, full + 1):
        scene.frame_set(f)
        hips.append(src.matrix_world @ sp[MX + 'Hips'].head)
    N = len(hips)
    if travel:  # straight line from first to last frame: the forward progress
        drift = [hips[0] + (hips[-1] - hips[0]) * (i / max(1, N - 1)) for i in range(N)]
    else:  # standing clips: keep the sway, centred on the average position
        mean = sum(hips, Vector()) / N
        drift = [mean for _ in range(N)]
    dist = (hips[-1] - hips[0]).xy.length
    secs = (full - f0) / scene.render.fps

    act = new_action(arm, name)
    order = _topo(arm)
    prev = {}
    for i, f in enumerate(range(f0, f1 + 1)):
        scene.frame_set(f)
        posed = {}
        for bname in order:
            bone = tb[bname]
            R = rest_t[bname]
            par = bone.parent.name if bone.parent else None
            if bname in calib:
                sname, C = calib[bname]
                Ws = ow @ sp[MX + sname].matrix.to_3x3().normalized()
                D = (Ws @ s_rest_rot[sname].inverted()) @ C @ R
                if par:
                    L = R.inverted() @ rest_t[par] @ posed[par].inverted() @ D
                else:
                    L = R.inverted() @ D
                posed[bname] = D
            else:
                L = Matrix.Identity(3)
                posed[bname] = (posed[par] @ rest_t[par].inverted() @ R) if par else R
            q = L.to_quaternion()
            if bname in prev and prev[bname].dot(q) < 0:
                q.negate()
            prev[bname] = q
            pb = arm.pose.bones[bname]
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = q
            if bname in calib or i == 0:
                pb.keyframe_insert('rotation_quaternion', frame=i + 1)
        h = hips[i] - drift[i]
        off = Vector((h.x * k, h.y * k, (hips[i].z - s_hip_rest.z) * k))
        pr = arm.pose.bones['root']
        pr.location = rest_t['root'].inverted() @ off
        pr.keyframe_insert('location', frame=i + 1)

    info = {'secs': round(secs, 3), 'speed': round(dist / secs * k, 3) if travel else 0.0, 'frames': f1 - f0 + 1}
    cleanup(objs, acts)
    return act, info


def clip_table():
    """MIXAMO_CLIPS='Idle=Idle.fbx,Walk=Walking.fbx,...' (defaults below) inside MIXAMO_DIR."""
    d = os.environ.get('MIXAMO_DIR')
    if not d:
        return {}
    spec = os.environ.get('MIXAMO_CLIPS', 'Idle=Idle.fbx,Walk=Walking.fbx,Run=Running.fbx,Talk=Talking.fbx')
    out = {}
    for part in spec.split(','):
        if '=' in part:
            clip, f = part.split('=', 1)
            p = os.path.join(d, f.strip())
            if os.path.exists(p):
                out[clip.strip()] = p
            else:
                print('Mixamo clip missing, keeping the built-in one:', p)
    return out
