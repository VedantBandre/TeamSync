from .permissions import is_demo_user


def activity_name(user):
    if is_demo_user(user):
        profile = getattr(user, "profile", None)
        if profile and profile.display_name:
            return profile.display_name
        return "Demo Guest"
    return user.username
