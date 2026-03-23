import torch
import torch.nn as nn
import torchvision.models as models


class FakeRealModel(nn.Module):
    def __init__(self, pretrained=False):
        super().__init__()

        # Backbone ResNet34
        self.backbone = models.resnet34(
            weights=models.ResNet34_Weights.DEFAULT if pretrained else None
        )

        # Get the in_features from the original fc layer
        in_features = self.backbone.fc.in_features

        # Replace the fc layer with a binary classifier
        self.backbone.fc = nn.Sequential(
            nn.Linear(in_features, 1),
            nn.Sigmoid()
        )

    def forward(self, x):
        x = self.backbone(x)
        return x
