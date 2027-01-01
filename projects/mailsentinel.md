# MailSentinel AI

[Back to Kunal’s portfolio](https://github.com/Kunal9608) · Phishing detection · Private source

A deceptive link and a persuasive email can be parts of the same scam. I evaluated them as separate classification tasks so I could measure what each model learned from its own input.

## Model evaluation

| Task | Model | Held-out examples | F1 |
| --- | --- | ---: | ---: |
| URL classification | Character TF-IDF and logistic regression | 47,224 | 0.992 |
| Email classification | DistilBERT fine-tuned with LoRA | 20,893 | 0.980 |

These are my offline test results. The two rows use different datasets. Their scores cannot be used to rank the models against one another or predict performance on new campaigns.

## URL classification

I grouped PhiUSIIL URLs by domain before splitting the data. Otherwise, a model could see links from a domain in training and then get credit for recognising similar links from the same domain during testing.

Character-level TF-IDF captures recurring fragments within the URL. A logistic regression model combines those features into a score. I used the validation set to choose a decision threshold before evaluating the held-out set.

## Email classification

I fine-tuned DistilBERT on 62,675 emails using a GPU with 6 GB of VRAM. LoRA trains small adapter matrices while leaving most of the base model fixed. That let me run the experiment locally with a smaller set of trainable parameters.

## What I would test next

Exact duplicates are only one source of overlap. Different messages can share a campaign template, and new campaigns can look different from the training data. A useful next evaluation would hold out entire campaigns and later time periods, then measure recall at a specified false-positive rate.

**Tools** · Python, scikit-learn, PyTorch, Hugging Face Transformers, LoRA
