from django.db import models


class GalleryImage(models.Model):
    """Business-wise and property-wise gallery photography."""

    business_category = models.ForeignKey(
        "businesses.BusinessCategory",
        on_delete=models.CASCADE,
        related_name="gallery_images",
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="gallery_images",
    )
    hall = models.ForeignKey(
        "businesses.Hall",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="gallery_images",
    )
    room_category = models.ForeignKey(
        "businesses.RoomCategory",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="gallery_images",
    )
    title = models.CharField(max_length=150)
    caption = models.CharField(max_length=255, blank=True)
    image = models.ImageField(upload_to="gallery/")
    display_order = models.PositiveIntegerField(default=0)
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "-created_at"]

    def __str__(self):
        return f"{self.title} ({self.business_category.name})"
